import { Lamina, AnalyzeResult } from '../api/client';

export type RootStackParamList = {
  Home:    undefined;
  History: { lamina: Lamina };
  Report:  { lamina: Lamina };
};
