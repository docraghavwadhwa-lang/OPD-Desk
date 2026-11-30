export type LabDepartment = 'Biochemistry' | 'Pathology' | 'Microbiology';

export interface LabOrderItem {
  id: string;
  department: LabDepartment;
  category: string;
  testName: string;
  notes?: string;
}

export interface LabDepartmentData {
  department: LabDepartment;
  categories: {
    name: string;
    tests: string[];
  }[];
}
