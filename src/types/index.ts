export * from './doctor';
export * from './patient';
export * from './clinical';
export * from './prescription';
export * from './labs';

export interface AdviceDetails {
  isBilingual: boolean;
  generalAdvice: string[];
  customAdvice: string;
  redFlags: string[];
  customRedFlags: string;
  followUp: string;
}
