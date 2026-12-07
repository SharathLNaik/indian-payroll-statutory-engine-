/// <reference types="vite/client" />
import JSZip from 'jszip';

export async function downloadAppSourceAsZip() {
  const zip = new JSZip();

  // Use Vite import.meta.glob to load all source files, configs, and server.ts as raw text
  const files = import.meta.glob(
    [
      '/src/**/*',
      '/server.ts',
      '/package.json',
      '/tsconfig.json',
      '/vite.config.ts',
      '/index.html',
    ],
    { eager: true, query: '?raw' }
  );

  for (const path in files) {
    const fileModule = files[path] as { default?: string } | string;
    const content = typeof fileModule === 'string' ? fileModule : fileModule.default || '';
    // Remove leading slash for clean relative paths in ZIP
    const relativePath = path.startsWith('/') ? path.substring(1) : path;
    zip.file(relativePath, content);
  }

  // Include current localStorage state backup as well
  try {
    const keys = Object.keys(localStorage);
    const backupObj: Record<string, any> = {};
    keys.forEach((k) => {
      if (k.includes('payroll')) {
        backupObj[k] = localStorage.getItem(k);
      }
    });
    if (Object.keys(backupObj).length > 0) {
      zip.file('backup_data/payroll_localstorage_backup.json', JSON.stringify(backupObj, null, 2));
    }
  } catch (e) {
    // ignore
  }

  // Generate blob and trigger download
  const content = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(content);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'Complete_Payroll_Application_Source_Code.zip');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
