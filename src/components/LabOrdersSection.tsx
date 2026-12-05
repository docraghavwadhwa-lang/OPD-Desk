import React, { useState } from 'react';
import { FlaskConical, Search, Check, Plus, Trash2, ChevronDown, ChevronRight } from 'lucide-react';
import { LabOrderItem, LabDepartment } from '../types/labs';
import { LAB_CATALOGUE } from '../data/labCatalogue';

interface LabOrdersSectionProps {
  labOrders: LabOrderItem[];
  onAddLabOrder: (order: LabOrderItem) => void;
  onRemoveLabOrder: (id: string) => void;
  onToggleLabTest: (department: LabDepartment, category: string, testName: string) => void;
}

export const LabOrdersSection: React.FC<LabOrdersSectionProps> = ({
  labOrders,
  onAddLabOrder,
  onRemoveLabOrder,
  onToggleLabTest,
}) => {
  const [activeDepartment, setActiveDepartment] = useState<LabDepartment>('Biochemistry');
  const [searchTerm, setSearchTerm] = useState('');
  // All sub-categories collapsed (closed) by default
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

  // Custom order inputs
  const [customTestName, setCustomTestName] = useState('');
  const [customDept, setCustomDept] = useState<LabDepartment>('Biochemistry');

  const isTestSelected = (testName: string) =>
    labOrders.some((order) => order.testName.toLowerCase() === testName.toLowerCase());

  // Reset all sub-categories to collapsed when switching departments
  const handleDepartmentChange = (dept: LabDepartment) => {
    setActiveDepartment(dept);
    setExpandedCategories({});
  };

  const isCategoryExpanded = (catName: string) => {
    // Searching always opens matching categories so filtered tests are immediately visible.
    if (searchTerm.trim().length > 0) return true;
    return !!expandedCategories[catName];
  };

  const toggleCategory = (catName: string) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [catName]: !isCategoryExpanded(catName),
    }));
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTestName.trim()) return;
    onAddLabOrder({
      id: `lab_${Date.now()}`,
      department: customDept,
      category: 'Others (Custom)',
      testName: customTestName.trim(),
    });
    setCustomTestName('');
  };

  const currentDeptData = LAB_CATALOGUE.find((d) => d.department === activeDepartment);

  // Filtered categories & tests based on search
  const filteredCategories = currentDeptData?.categories.map((cat) => {
    const matchingTests = cat.tests.filter((t) =>
      t.toLowerCase().includes(searchTerm.toLowerCase().trim())
    );
    return {
      ...cat,
      matchingTests,
    };
  }).filter((cat) => cat.matchingTests.length > 0 || cat.name.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="bg-white rounded-card shadow-card border border-slate-200/80 p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#eef2ff] text-[#3730a3] flex items-center justify-center font-bold text-xs border border-[#e0e7ff]">
            7
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">
              Laboratory Orders Catalogue (3 Departments)
            </h2>
            <p className="text-[11px] text-slate-500">
              Biochemistry, Pathology & Microbiology with fast search & custom lab requisitions
            </p>
          </div>
        </div>

        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#eef2ff] text-[#3730a3] border border-[#e0e7ff]">
          {labOrders.length} tests ordered
        </span>
      </div>

      {/* Department Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        {(['Biochemistry', 'Pathology', 'Microbiology'] as LabDepartment[]).map((dept) => {
          const count = labOrders.filter((o) => o.department === dept).length;
          return (
            <button
              key={dept}
              type="button"
              onClick={() => handleDepartmentChange(dept)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                activeDepartment === dept
                  ? 'bg-[#3730a3] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>{dept}</span>
              {count > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                    activeDepartment === dept ? 'bg-white text-[#3730a3]' : 'bg-[#e0e7ff] text-[#3730a3] font-bold'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder={`Search ${activeDepartment} tests (e.g. CBC, LFT, Creatinine, Culture, TSH)...`}
          className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] bg-white"
        />
      </div>

      {/* Categories & Test Grid */}
      <div className="space-y-3 max-h-80 overflow-y-auto pr-1 border border-slate-100 rounded-xl p-2 bg-slate-50/40">
        {filteredCategories?.map((cat) => {
          const isExpanded = isCategoryExpanded(cat.name);
          const selectedInCat = cat.tests.filter((t) => isTestSelected(t)).length;

          return (
            <div key={cat.name} className="border border-slate-200 rounded-xl bg-white overflow-hidden shadow-2xs">
              <button
                type="button"
                onClick={() => toggleCategory(cat.name)}
                className="w-full px-3 py-2 bg-slate-50 hover:bg-slate-100/80 text-left flex items-center justify-between text-xs font-bold text-slate-800 transition-colors"
              >
                <span className="flex items-center gap-1.5">
                  {isExpanded ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
                  {cat.name}
                </span>
                {selectedInCat > 0 && (
                  <span className="text-[10px] bg-[#eef2ff] text-[#3730a3] border border-[#e0e7ff] px-2 py-0.5 rounded-full font-bold">
                    {selectedInCat} ordered
                  </span>
                )}
              </button>

              {isExpanded && (
                <div className="p-3 flex flex-wrap gap-1.5 animate-fade-in">
                  {(searchTerm ? cat.matchingTests : cat.tests).map((test) => {
                    const active = isTestSelected(test);
                    return (
                      <button
                        key={test}
                        type="button"
                        onClick={() => onToggleLabTest(activeDepartment, cat.name, test)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all flex items-center gap-1 ${
                          active
                            ? 'bg-[#3730a3] text-white shadow-2xs'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                        {test}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Others, Please Specify for Lab Orders */}
      <form onSubmit={handleAddCustom} className="pt-2 flex items-center gap-2">
        <select
          value={customDept}
          onChange={(e) => setCustomDept(e.target.value as LabDepartment)}
          className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white font-medium"
        >
          <option value="Biochemistry">Biochemistry</option>
          <option value="Pathology">Pathology</option>
          <option value="Microbiology">Microbiology</option>
        </select>
        <input
          type="text"
          value={customTestName}
          onChange={(e) => setCustomTestName(e.target.value)}
          placeholder="Others, please specify custom lab test name..."
          className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-[#818cf8] bg-white"
        />
        <button
          type="submit"
          className="px-3 py-1.5 text-xs font-semibold text-[#3730a3] bg-[#eef2ff] hover:bg-[#e0e7ff] border border-[#e0e7ff] rounded-lg flex items-center gap-1 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Other</span>
        </button>
      </form>

      {/* Selected Lab Orders Summary */}
      {labOrders.length > 0 && (
        <div className="p-3 bg-[#eef2ff]/50 border border-[#e0e7ff] rounded-xl space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-[#3730a3]">
            <span>Selected Lab Requisitions ({labOrders.length}):</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {labOrders.map((order) => (
              <span
                key={order.id}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white text-slate-800 text-xs font-medium border border-[#e0e7ff] shadow-2xs"
              >
                <b className="text-[#3730a3]">[{order.department.substring(0, 4)}]</b>
                {order.testName}
                <button
                  type="button"
                  onClick={() => onRemoveLabOrder(order.id)}
                  className="text-slate-400 hover:text-slate-700 ml-1"
                  title="Remove test"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
