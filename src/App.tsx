/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { tauriInvoke, openFileDialog, saveFileDialog } from './api';
import { Apartment, Settings, BuildingRef } from './types';

export default function App() {
  const [apartments, setApartments] = useState<Apartment[]>([]);
  const [settings, setSettings] = useState<Settings>({
    condominiumName: '',
    iban: '',
    edrpou: '',
  });
  const [buildings, setBuildings] = useState<BuildingRef[]>([]);
  const [activeBuildingId, setActiveBuildingId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newBuildingName, setNewBuildingName] = useState('');

  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('');
  const [showSettings, setShowSettings] = useState(false);

  // Load initial settings and buildings
  useEffect(() => {
    tauriInvoke<Settings>('load_settings').then((data) => setSettings(data));
    tauriInvoke<BuildingRef[]>('load_buildings').then(setBuildings);
  }, []);

  const handleAddBuilding = async () => {
    if (!newBuildingName.trim()) return;
    const path = await openFileDialog();
    if (!path) return;
    
    // Using a simple random string for ID as crypto.randomUUID might not be available in older environments
    const newId = Math.random().toString(36).substring(2, 9);
    const newBuilding: BuildingRef = {
      id: newId,
      name: newBuildingName,
      path: path
    };
    
    const updated = [...buildings, newBuilding];
    setBuildings(updated);
    await tauriInvoke('save_buildings', { buildings: updated });
    setShowAddModal(false);
    setNewBuildingName('');
    
    // Auto load it
    loadBuildingData(newBuilding);
  };

  const loadBuildingData = async (building: BuildingRef) => {
    setActiveBuildingId(building.id);
    setIsLoading(true);
    setLoadingMsg('Завантаження даних...');
    try {
      const data = await tauriInvoke<Apartment[]>('load_condominium_file', { path: building.path });
      setApartments(data);
      setShowSettings(false);
    } catch (e) {
      console.error(e);
      alert('Не вдалося завантажити файл');
    } finally {
      setIsLoading(false);
      setLoadingMsg('');
    }
  };

  const handleGeneratePdf = async (apt: Apartment) => {
    try {
      const defaultName = `Квитанція_кв_${apt.apartmentNumber}.pdf`;
      const savePath = await saveFileDialog(defaultName);
      
      if (!savePath) return; // User cancelled

      setIsLoading(true);
      setLoadingMsg(`Генерація PDF для квартири ${apt.apartmentNumber}...`);

      const result = await tauriInvoke<string>('generate_receipt_pdf', { 
        apartment: apt, 
        settings,
        savePath
      });
      alert(`Квитанцію успішно збережено`);
    } catch (e) {
      console.error(e);
      alert('Не вдалося згенерувати PDF');
    } finally {
      setIsLoading(false);
      setLoadingMsg('');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await tauriInvoke('save_settings', { settings });
      setShowSettings(false);
    } catch (e) {
      console.error(e);
    } finally {
        setIsLoading(false);
    }
  };

  const filteredApartments = useMemo(() => {
    const q = search.toLowerCase();
    return apartments.filter(a => 
      a.apartmentNumber.toLowerCase().includes(q) || 
      a.ownerName.toLowerCase().includes(q)
    );
  }, [search, apartments]);

  // Derived stats
  const totalCollections = apartments.reduce((acc, apt) => acc + apt.monthlyPayment, 0);
  const totalDebt = apartments.reduce((acc, apt) => acc + apt.currentDebt, 0);
  const activeTenants = apartments.length;
  const currentMonthYear = new Date().toLocaleString('uk-UA', { month: 'short', year: 'numeric' }).toUpperCase();

  return (
    <div className="flex h-screen w-full bg-slate-50 font-sans text-slate-900 overflow-hidden">
      {/* Navigation Sidebar */}
      <aside className="w-64 flex-shrink-0 bg-slate-900 flex flex-col border-r border-slate-800 z-20">
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-500 rounded-sm flex items-center justify-center font-bold text-white">
              О
            </div>
            <h1 className="text-lg font-semibold text-white tracking-tight">ОСББ Менеджер</h1>
          </div>
        </div>
        <nav className="flex-1 py-4 overflow-y-auto">
          <div className="px-6 py-2 text-xs font-bold text-slate-500 uppercase tracking-widest">Будинки</div>
          {buildings.map(b => (
            <button 
              key={b.id}
              onClick={() => loadBuildingData(b)}
              className={`w-full text-left flex items-center gap-3 px-6 py-3 font-medium transition-colors ${activeBuildingId === b.id ? 'bg-indigo-600/10 border-r-4 border-indigo-500 text-indigo-400' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
            >
              <span className="text-xl">🏢</span> {b.name}
            </button>
          ))}
          <div className="px-6 py-4">
            <button 
              onClick={() => setShowAddModal(true)}
              className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded border border-slate-700 font-medium transition-colors"
            >
              + Додати будинок
            </button>
          </div>

          <div className="px-6 py-2 mt-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Головне меню</div>
          <button 
            onClick={() => setShowSettings(false)}
            className={`w-full text-left flex items-center gap-3 px-6 py-3 font-medium transition-colors ${!showSettings ? 'bg-indigo-600/10 border-r-4 border-indigo-500 text-indigo-400' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}>
            <span className="text-xl">⊞</span> Реєстр мешканців
          </button>
          <button 
            onClick={() => setShowSettings(true)}
            className={`w-full text-left flex items-center gap-3 px-6 py-3 font-medium transition-colors ${showSettings ? 'bg-indigo-600/10 border-r-4 border-indigo-500 text-indigo-400' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}>
            <span className="text-xl">⚙</span> Налаштування
          </button>
        </nav>
        <div className="p-6 mt-auto border-t border-slate-800 bg-slate-950/50">
          <div className="text-[10px] text-slate-500 uppercase font-bold mb-1">Активний файл</div>
          <div className="text-xs text-slate-300 truncate">
            {activeBuildingId ? buildings.find(b => b.id === activeBuildingId)?.path || 'Файл не вибрано' : 'Файл не вибрано'}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Header Bar */}
        <header className="h-16 flex-shrink-0 bg-white border-b border-slate-200 flex items-center justify-between px-8">
          <div className="flex items-center gap-4">
            <div className="relative">
              <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">⌕</span>
              <input 
                type="text" 
                placeholder="Пошук за квартирою чи ПІБ..." 
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-md text-sm w-96 focus:ring-2 focus:ring-indigo-500/20 outline-none"
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500">
              Статус даних: <span className={apartments.length ? "text-emerald-600 font-bold uppercase" : "text-slate-400 font-bold uppercase"}>{apartments.length ? "Завантажено" : "Очікування"}</span>
            </span>
            <button 
              onClick={() => setShowAddModal(true)} 
              disabled={isLoading}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 transition-colors text-white text-sm font-semibold rounded-md shadow-sm"
            >
              Додати будинок
            </button>
          </div>
        </header>

        {showSettings ? (
          <section className="p-8 flex-1 overflow-auto">
            <div className="bg-white p-6 border border-slate-200 rounded-lg shadow-sm">
              <h2 className="text-lg font-bold text-slate-900 mb-4">Налаштування ОСББ</h2>
              <form onSubmit={handleSaveSettings} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Назва ОСББ</label>
                  <input 
                    type="text" 
                    value={settings.condominiumName}
                    onChange={e => setSettings({...settings, condominiumName: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">IBAN</label>
                  <input 
                    type="text" 
                    value={settings.iban}
                    onChange={e => setSettings({...settings, iban: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">ЄДРПОУ</label>
                  <input 
                    type="text" 
                    value={settings.edrpou}
                    onChange={e => setSettings({...settings, edrpou: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                    required
                  />
                </div>
                <div className="md:col-span-3 flex justify-end">
                  <button type="submit" className="px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-md shadow-sm hover:bg-indigo-700 transition-colors">
                    Зберегти налаштування
                  </button>
                </div>
              </form>
            </div>
          </section>
        ) : (
          <>
            {/* Statistics Grid */}
            <section className="grid grid-cols-1 md:grid-cols-4 gap-6 p-8 flex-shrink-0">
              <div className="bg-white p-5 border border-slate-200 rounded-lg shadow-sm">
                <div className="text-xs font-bold text-slate-400 uppercase mb-1">Разом нараховано</div>
                <div className="text-2xl font-bold font-mono">₴{totalCollections.toFixed(2)}</div>
              </div>
              <div className="bg-white p-5 border border-slate-200 rounded-lg shadow-sm">
                <div className="text-xs font-bold text-slate-400 uppercase mb-1">Загальний борг</div>
                <div className="text-2xl font-bold font-mono text-red-600">₴{totalDebt.toFixed(2)}</div>
              </div>
              <div className="bg-white p-5 border border-slate-200 rounded-lg shadow-sm">
                <div className="text-xs font-bold text-slate-400 uppercase mb-1">Кількість мешканців</div>
                <div className="text-2xl font-bold font-mono">{activeTenants}</div>
              </div>
              <div className="bg-white p-5 border border-slate-200 rounded-lg shadow-sm">
                <div className="text-xs font-bold text-slate-400 uppercase mb-1">Місяць / Рік</div>
                <div className="text-2xl font-bold font-mono">{currentMonthYear}</div>
              </div>
            </section>

            {/* Ledger Table */}
            <section className="flex-1 px-8 pb-8 overflow-hidden flex flex-col min-h-0">
              {apartments.length === 0 ? (
                <div className="flex-1 border border-slate-200 bg-white rounded-lg flex flex-col items-center justify-center shadow-sm">
                  <div className="text-4xl text-slate-300 mb-4">⊞</div>
                  <p className="text-lg font-medium text-slate-500">Дані не завантажено.</p>
                  <p className="text-sm text-slate-400 mt-1">Завантажте файл з даними через панель керування.</p>
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-lg flex flex-col h-full shadow-sm overflow-hidden">
                  <div className="overflow-auto flex-1">
                    <table className="w-full text-left border-collapse min-w-[800px]">
                      <thead>
                        <tr className="bg-slate-50 sticky top-0 z-10">
                          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase border-b border-slate-200 w-20">Кв.</th>
                          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase border-b border-slate-200">Власник</th>
                          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase border-b border-slate-200 text-right">Площа (м²)</th>
                          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase border-b border-slate-200 text-right">Тариф</th>
                          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase border-b border-slate-200 text-right">Нараховано</th>
                          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase border-b border-slate-200 text-right">Борг</th>
                          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase border-b border-slate-200 text-center w-32">Дія</th>
                        </tr>
                      </thead>
                      <tbody className="text-sm divide-y divide-slate-100">
                        {filteredApartments.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="px-4 py-8 text-center text-slate-400 font-medium">
                              Збігів не знайдено.
                            </td>
                          </tr>
                        ) : (
                          filteredApartments.map((apt) => (
                            <tr key={apt.apartmentNumber} className="hover:bg-slate-50 transition-colors">
                              <td className="px-4 py-3 font-mono text-slate-600">{apt.apartmentNumber}</td>
                              <td className="px-4 py-3 font-medium text-slate-900">{apt.ownerName}</td>
                              <td className="px-4 py-3 text-right text-slate-600">{apt.areaSqM.toFixed(1)}</td>
                              <td className="px-4 py-3 text-right text-slate-500">₴{apt.tariff.toFixed(2)}</td>
                              <td className="px-4 py-3 text-right font-semibold text-slate-900">₴{apt.monthlyPayment.toFixed(2)}</td>
                              <td className={`px-4 py-3 text-right font-mono ${apt.currentDebt > 0 ? 'text-red-600' : apt.currentDebt < 0 ? 'text-emerald-600' : 'text-slate-500'}`}>
                                {apt.currentDebt > 0 ? `₴${apt.currentDebt.toFixed(2)}` : apt.currentDebt < 0 ? `-₴${Math.abs(apt.currentDebt).toFixed(2)}` : '₴0.00'}
                              </td>
                              <td className="px-4 py-3 text-center">
                                <button 
                                  onClick={() => handleGeneratePdf(apt)}
                                  className="px-3 py-1 bg-white border border-slate-200 rounded text-xs font-bold text-slate-700 hover:border-indigo-500 hover:text-indigo-600 transition-colors"
                                >
                                  Оплата
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                  <div className="h-12 bg-slate-50 border-t border-slate-200 px-4 flex items-center justify-between flex-shrink-0">
                    <div className="text-[11px] text-slate-500 font-bold uppercase">
                      Всього записів: {filteredApartments.length}
                    </div>
                  </div>
                </div>
              )}
            </section>
          </>
        )}

        {/* Footer Info Bar */}
        <footer className="bg-slate-100 border-t border-slate-200 h-10 flex-shrink-0 px-8 flex items-center justify-between text-[11px] font-medium text-slate-500 z-10">
          <div className="flex gap-6">
            <span>ЄДРПОУ: {settings.edrpou || 'Не задано'}</span>
            <span>IBAN: {settings.iban || 'Не задано'}</span>
          </div>
          <div className="flex gap-4">
            <span className="flex items-center gap-1">
              <span className={`w-2 h-2 rounded-full ${apartments.length ? 'bg-emerald-500' : 'bg-slate-400'}`}></span> Локальне сховище
            </span>
          </div>
        </footer>
      </main>

      {/* Loading Overlay */}
      {isLoading && (
        <div className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-xl border border-slate-200 flex flex-col items-center gap-4">
            <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-slate-700 font-bold text-sm tracking-wide">{loadingMsg}</p>
          </div>
        </div>
      )}

      {/* Add Building Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white p-8 rounded-xl shadow-2xl border border-slate-200 w-full max-w-md">
            <h2 className="text-xl font-bold text-slate-900 mb-2">Новий будинок</h2>
            <p className="text-sm text-slate-500 mb-6">Введіть назву ОСББ чи будинку, а потім виберіть файл з даними (.xlsx або .csv).</p>
            
            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Назва будинку</label>
            <input 
              type="text" 
              value={newBuildingName}
              onChange={e => setNewBuildingName(e.target.value)}
              placeholder="напр. ОСББ Затишок"
              className="w-full bg-slate-50 border border-slate-200 rounded-md px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none mb-6"
              autoFocus
            />
            
            <div className="flex items-center justify-end gap-3 mt-2">
              <button 
                onClick={() => {
                  setShowAddModal(false);
                  setNewBuildingName('');
                }}
                className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-100 rounded-md transition-colors"
              >
                Скасувати
              </button>
              <button 
                onClick={handleAddBuilding}
                disabled={!newBuildingName.trim()}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 transition-colors text-white font-semibold rounded-md shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Вибрати файл та додати
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
