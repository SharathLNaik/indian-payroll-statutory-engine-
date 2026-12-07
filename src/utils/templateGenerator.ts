import * as XLSX from 'xlsx';
import { MASTER_DATA_DICTIONARY } from '../data/dataDictionary';
import { SAMPLE_PAYROLL_REGISTER } from '../data/samplePayrollData';

export function downloadMasterExcelTemplate(): void {
  const wb = XLSX.utils.book_new();

  // Create Header Row from Master Data Dictionary
  const headers = MASTER_DATA_DICTIONARY.map((f) => f.displayName);

  // Format sample row 1
  const sampleRow = SAMPLE_PAYROLL_REGISTER[0];
  const rowData: Record<string, any> = {};

  MASTER_DATA_DICTIONARY.forEach((f) => {
    rowData[f.displayName] = (sampleRow as any)[f.key] ?? '';
  });

  const ws = XLSX.utils.json_to_sheet([rowData], { header: headers });

  // Set column widths
  ws['!cols'] = headers.map((h) => ({ wch: Math.max(h.length + 3, 14) }));

  XLSX.utils.book_append_sheet(wb, ws, 'Payroll_Register_Master');

  // Also add Data Dictionary sheet in the template for HR guidance
  const dictData = MASTER_DATA_DICTIONARY.map((f) => ({
    Field_Name: f.displayName,
    Internal_Key: f.key,
    Category: f.category,
    Description: f.description,
    Statutory_Role: f.statutoryRole || 'General Master',
  }));
  const wsDict = XLSX.utils.json_to_sheet(dictData);
  XLSX.utils.book_append_sheet(wb, wsDict, 'Data_Dictionary_Guide');

  const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([excelBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'Master_Payroll_Register_Template.xlsx');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const downloadPayrollRegisterTemplate = downloadMasterExcelTemplate;
