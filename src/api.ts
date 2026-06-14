import { Apartment, Settings } from './types';

export async function openFileDialog(): Promise<string | null> {
  // Check if running in Tauri
  const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
  
  if (isTauri) {
    try {
      const { open } = await import('@tauri-apps/plugin-dialog');
      const selected = await open({
        filters: [{ name: 'Дані', extensions: ['csv', 'xlsx'] }],
        multiple: false,
      });
      return selected as string | null;
    } catch (e) {
      console.error("Failed to open dialog", e);
    }
  }
  
  // Fallback for web browser (simulating file selection)
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.csv, .xlsx';
    input.onchange = (e) => {
      const target = e.target as HTMLInputElement;
      if (target.files && target.files.length > 0) {
        resolve(target.files[0].name); // In browser, we can only get the name, not full path
      } else {
        resolve(null);
      }
    };
    input.click();
  });
}

export async function saveFileDialog(defaultName: string): Promise<string | null> {
  const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
  
  if (isTauri) {
    try {
      const { save } = await import('@tauri-apps/plugin-dialog');
      const selectedPath = await save({
        defaultPath: defaultName,
        filters: [{ name: 'PDF Document', extensions: ['pdf'] }],
      });
      return selectedPath as string | null;
    } catch (e) {
      console.error("Failed to open save dialog", e);
    }
  }
  
  // Fallback for web browser
  return `/mock/downloads/${defaultName}`;
}

export async function tauriInvoke<T>(cmd: string, args?: any): Promise<T> {
  const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
  
  if (isTauri) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      return await invoke(cmd, args);
    } catch (e) {
      console.error(`Failed to call Tauri invoke for ${cmd}`, e);
      throw e;
    }
  }

  // --- FALLBACK MOCK IMPLEMENTATION FOR BROWSER ---
  console.log(`[Browser Mock] Calling command: ${cmd}`, args);
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      switch (cmd) {
        case 'load_condominium_file':
          resolve([
            {
              apartmentNumber: '1',
              condominium: 'Mock Будинок',
              ownerName: 'Іван Петренко (Імітація в Web)',
              areaSqM: 45.5,
              tariff: 2.0,
              monthlyPayment: 91.0,
              currentDebt: 0.0,
            }
          ] as any);
          break;
        case 'generate_receipt_pdf':
          resolve(`Реквізити (PDF) збережено як ${args.savePath}` as any);
          break;
        case 'load_settings':
          const savedSettings = localStorage.getItem('condoflow_settings');
          resolve(savedSettings ? JSON.parse(savedSettings) : {
            condominiumName: 'ОСББ Мокове',
            iban: 'UA123456789000000000000000000',
            edrpou: '12345678'
          });
          break;
        case 'save_settings':
          localStorage.setItem('condoflow_settings', JSON.stringify(args.settings));
          resolve(undefined as any);
          break;
        case 'load_buildings':
          const savedBuildings = localStorage.getItem('condoflow_buildings');
          resolve(savedBuildings ? JSON.parse(savedBuildings) : []);
          break;
        case 'save_buildings':
          localStorage.setItem('condoflow_buildings', JSON.stringify(args.buildings));
          resolve(undefined as any);
          break;
        default:
          reject(`Command not mocked: ${cmd}`);
      }
    }, 300);
  });
}
