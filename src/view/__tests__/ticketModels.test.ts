import { parseLocalizedDate } from '../ticketModels';

describe('parseLocalizedDate', () => {

  // --- Tests de Base ---
  it('should return null if the date string is empty or null', () => {
    expect(parseLocalizedDate('', 'fr')).toBeNull();
    expect(parseLocalizedDate(null as any, 'en')).toBeNull();
  });

  // --- Tests ISO (YYYY-MM-DD) ---
  it('should correctly parse ISO date format (YYYY-MM-DD)', () => {
    const date = parseLocalizedDate('2023-12-25', 'en');
    expect(date).toEqual(new Date(2023, 11, 25));
  });
  
  it('should correctly parse ISO date format with time', () => {
    const date = parseLocalizedDate('2023-12-25T10:00:00.000Z', 'en');
    expect(date).not.toBeNull();
    expect(date!.getFullYear()).toBe(2023);
    expect(date!.getMonth()).toBe(11); // December is month 11
  });

  // --- Tests Français (DD/MM/YYYY) ---
  it('should correctly parse French date format (DD/MM/YYYY)', () => {
    const date = parseLocalizedDate('25/12/2023', 'fr');
    expect(date).toEqual(new Date(2023, 11, 25));
  });

  it('should return null for invalid French date', () => {
    const date = parseLocalizedDate('25/13/2023', 'fr');
    expect(date).toBeNull();
  });
  
  // --- Tests Anglais (MM/DD/YYYY) ---
  it('should correctly parse English date format (MM/DD/YYYY)', () => {
    const date = parseLocalizedDate('12/25/2023', 'en');
    expect(date).toEqual(new Date(2023, 11, 25));
  });

  it('should return null for invalid English date', () => {
    const date = parseLocalizedDate('13/25/2023', 'en');
    expect(date).toBeNull();
  });

  // --- Tests de Fallback ---
  it('should handle "Month Day, Year" format', () => {
    const date = parseLocalizedDate('December 25, 2023', 'en');
    expect(date).toEqual(new Date(2023, 11, 25));
  });
  
  it('should return null for a completely invalid date string', () => {
    const date = parseLocalizedDate('this is not a date', 'en');
    expect(date).toBeNull();
  });
  
  // --- Tests aux Limites ---
  it('should correctly handle leap years', () => {
    const date = parseLocalizedDate('29/02/2024', 'fr');
    expect(date).toEqual(new Date(2024, 1, 29));
  });
  
  it('should return null for non-leap years', () => {
    const date = parseLocalizedDate('29/02/2023', 'fr');
    expect(date).toBeNull();
  });
  
});