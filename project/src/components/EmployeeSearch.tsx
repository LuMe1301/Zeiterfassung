import React, { useState } from 'react';
import { Search, User, Mail, Building, Calendar, X } from 'lucide-react';
import { Employee } from '../lib/supabase';

interface EmployeeSearchProps {
  employees: Employee[];
  onSelectEmployee: (employee: Employee) => void;
}

export const EmployeeSearch: React.FC<EmployeeSearchProps> = ({
  employees,
  onSelectEmployee
}) => {
  console.log('👥 [DEBUG] EmployeeSearch received employees:', {
    count: employees.length,
    employees: employees.slice(0, 2) // Show first 2 employees for debugging
  });
  
  const [searchTerm, setSearchTerm] = useState('');
  const [activeSearchTerm, setActiveSearchTerm] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [viewMode, setViewMode] = useState<'search' | 'companies'>('companies');

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setActiveSearchTerm(searchTerm);
    setViewMode('search');
    console.log('🔍 Searching for:', searchTerm);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const clearSearch = () => {
    setSearchTerm('');
    setActiveSearchTerm('');
    setSelectedDepartment('');
    setViewMode('companies');
  };
  
  // Get unique companies from department field, filter out empty/null values
  const companies = [...new Set(
    employees
      .map(emp => emp.department)
      .filter(dept => dept && dept.trim() !== '')
  )].sort();
  
  // Get employees for selected company (from department field)
  const companyEmployees = selectedDepartment 
    ? employees.filter(emp => emp.department === selectedDepartment)
    : [];
  
  // Improved search: finds partial matches in any part of the name
  const filteredEmployees = employees.filter(employee => {
    const searchQuery = activeSearchTerm.toLowerCase();
    
    if (!activeSearchTerm) return true;
    
    // Create searchable text from employee fields
    const searchableFields = [
      employee.full_name || '',
      employee.employee_id || '',
      employee.email || '',
      employee.department || '',
      employee.position || '',
      employee.workplace || ''
    ];
    
    const searchableText = searchableFields.join(' ').toLowerCase();
    
    // Split search into words and check if ANY word matches (partial matching)
    const searchWords = searchQuery.split(/\s+/).filter(word => word.length > 0);
    
    // For each search word, check if it's found as substring in any field
    return searchWords.some(word => searchableText.includes(word));
  });


  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200">
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-800">Mitarbeiter finden</h2>
          <div className="flex gap-2">
            <button
              onClick={() => setViewMode('companies')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                viewMode === 'companies'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Nach Firma
            </button>
            <button
              onClick={() => setViewMode('search')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                viewMode === 'search'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Suchen
            </button>
          </div>
        </div>
        
        {viewMode === 'search' && (
          <form onSubmit={handleSearch} className="flex gap-4 mb-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Name, Mitarbeiter-ID, E-Mail oder Abteilung suchen..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyPress={handleKeyPress}
                className="w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={clearSearch}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            
            <button
              type="submit"
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors flex items-center gap-2"
            >
              <Search className="w-4 h-4" />
              Suchen
            </button>
          </form>
        )}

        {viewMode === 'companies' && selectedDepartment && (
          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center justify-between">
              <p className="text-sm text-blue-800">
                <strong>Firma:</strong> {selectedDepartment} 
                <span className="ml-2 text-blue-600">({companyEmployees.length} Mitarbeiter)</span>
              </p>
              <button
                onClick={() => setSelectedDepartment('')}
                className="text-blue-600 hover:text-blue-800 underline text-sm"
              >
                Zurück zu allen Firmen
              </button>
            </div>
          </div>
        )}

        {viewMode === 'search' && activeSearchTerm && (
          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>Suche nach:</strong> "{activeSearchTerm}" 
              <span className="ml-2 text-blue-600">({filteredEmployees.length} Ergebnisse)</span>
              <button
                onClick={clearSearch}
                className="ml-3 text-blue-600 hover:text-blue-800 underline"
              >
                Zurücksetzen
              </button>
            </p>
          </div>
        )}
      </div>

      <div className="p-6">
        {viewMode === 'companies' && !selectedDepartment ? (
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              Firmen auswählen ({companies.length} Firmen):
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {companies.map(company => {
                const employeeCount = employees.filter(emp => emp.department === company).length;
                return (
                  <div
                    key={company}
                    onClick={() => setSelectedDepartment(company)}
                    className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 hover:shadow-md transition-all cursor-pointer bg-gradient-to-r from-blue-50 to-indigo-50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="bg-blue-100 p-3 rounded-lg">
                        <Building className="w-6 h-6 text-blue-600" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-800">{company}</h4>
                        <p className="text-sm text-gray-600">{employeeCount} Mitarbeiter</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            
            {companies.length === 0 && (
              <div className="text-center py-8">
                <Building className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">Keine Firmen gefunden</p>
                <p className="text-sm text-gray-500 mt-2">
                  Überprüfen Sie, ob Mitarbeiter in der Datenbank vorhanden sind
                </p>
              </div>
            )}
          </div>
        ) : viewMode === 'companies' && selectedDepartment ? (
          companyEmployees.length === 0 ? (
            <div className="text-center py-8">
              <User className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">Keine Mitarbeiter in dieser Firma</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {companyEmployees.map(employee => (
                <div
                  key={employee.id}
                  onClick={() => onSelectEmployee(employee)}
                  className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 hover:shadow-md transition-all cursor-pointer"
                >
                  <div className="flex items-start gap-3">
                    <div className="bg-blue-100 p-2 rounded-lg">
                      <User className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-gray-800 truncate">{employee.full_name}</h3>
                      <p className="text-sm text-gray-600 mb-2">ID: {employee.employee_id}</p>
                      
                      {employee.email && (
                        <div className="flex items-center gap-1 text-sm text-gray-600 mb-1">
                          <Mail className="w-3 h-3" />
                          <span className="truncate">{employee.email}</span>
                        </div>
                      )}
                      
                      {employee.workplace && (
                        <div className="flex items-center gap-1 text-sm text-gray-600 mb-1">
                          <Building className="w-3 h-3" />
                          <span>{employee.workplace}</span>
                        </div>
                      )}
                      
                      <div className="flex items-center gap-1 text-sm text-gray-600">
                        <Calendar className="w-3 h-3" />
                        <span>{employee.daily_hours}h/Tag</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : filteredEmployees.length === 0 ? (
          <div className="text-center py-8">
            <User className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">
              {activeSearchTerm 
                ? `Keine Mitarbeiter gefunden für "${activeSearchTerm}"`
                : employees.length === 0 
                  ? 'Keine Mitarbeiter in der Datenbank'
                  : 'Keine Mitarbeiter gefunden'
              }
            </p>
            {activeSearchTerm && (
              <button
                onClick={clearSearch}
                className="mt-2 text-blue-600 hover:text-blue-800 underline"
              >
                Suche zurücksetzen
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredEmployees.map(employee => (
              <div
                key={employee.id}
                onClick={() => onSelectEmployee(employee)}
                className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 hover:shadow-md transition-all cursor-pointer"
              >
                <div className="flex items-start gap-3">
                  <div className="bg-blue-100 p-2 rounded-lg">
                    <User className="w-5 h-5 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-gray-800 truncate">{employee.full_name}</h3>
                    <p className="text-sm text-gray-600 mb-2">ID: {employee.employee_id}</p>
                    
                    {employee.email && (
                      <div className="flex items-center gap-1 text-sm text-gray-600 mb-1">
                        <Mail className="w-3 h-3" />
                        <span className="truncate">{employee.email}</span>
                      </div>
                    )}
                    
                    {employee.department && (
                      <div className="flex items-center gap-1 text-sm text-gray-600 mb-1">
                        <Building className="w-3 h-3" />
                        <span>{employee.department}</span>
                      </div>
                    )}
                    
                    <div className="flex items-center gap-1 text-sm text-gray-600">
                      <Calendar className="w-3 h-3" />
                      <span>{employee.daily_hours}h/Tag</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};