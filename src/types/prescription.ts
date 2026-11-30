export type DosageForm = 'Tab' | 'Cap' | 'Syp' | 'Inj' | 'Drops' | 'Oint' | 'Inhaler' | 'Powder' | 'Others';

export interface MedicationItem {
  id: string;
  genericName: string; // Formatted in CAPITAL letters
  brandName?: string;
  dosageForm: DosageForm;
  strength: string;
  dose: string;
  frequency: string;
  timing: string;
  duration: string;
  totalQuantity: string;
  instructions?: string;
}
