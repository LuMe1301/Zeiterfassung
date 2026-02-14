import React, { useState } from 'react';
import { Users, UserCheck, Clock, Building, Building2, CheckSquare } from 'lucide-react';
import { AGB } from './AGB';
import { Datenschutz } from './Datenschutz';

interface LoginSelectionProps {
  onSelectLogin: (type: 'hr' | 'employee' | 'approver') => void;
}

export const LoginSelection: React.FC<LoginSelectionProps> = ({ onSelectLogin }) => {
  const [showAGB, setShowAGB] = useState(false);
  const [showDatenschutz, setShowDatenschutz] = useState(false);

  return (
    <>
      {showAGB && <AGB onClose={() => setShowAGB(false)} />}
      {showDatenschutz && <Datenschutz onClose={() => setShowDatenschutz(false)} />}
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center px-4">
      <div className="max-w-4xl w-full">
        <div className="text-center mb-12">
          <div className="bg-blue-600 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
            <Clock className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-gray-800 mb-4">TimeTracker Pro</h1>
          <p className="text-xl text-gray-600">Digitale Arbeitszeiterfassung</p>
          <p className="text-gray-500 mt-2">Wählen Sie Ihren Zugangsbereich</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Employee Login */}
          <div
            onClick={() => onSelectLogin('employee')}
            className="bg-white rounded-2xl shadow-xl p-8 cursor-pointer transform transition-all duration-200 hover:scale-105 hover:shadow-2xl border-2 border-transparent hover:border-blue-300 flex flex-col"
          >
            <div className="text-center flex flex-col h-full">
              <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                <UserCheck className="w-8 h-8 text-green-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-4">Mitarbeiter Login</h2>
              <p className="text-gray-600 mb-6">
                Für Mitarbeiter zur Eingabe der Arbeitszeiten
              </p>
              <div className="space-y-3 text-sm text-gray-500 mb-8">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  <span>Arbeitszeiten erfassen</span>
                </div>
                <div className="flex items-center gap-2">
                  <Building className="w-4 h-4" />
                  <span>Urlaub & Krankheit eintragen</span>
                </div>
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4" />
                  <span>Persönliche Zeitübersicht</span>
                </div>
              </div>
              <button className="w-full bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition-colors font-medium mt-auto">
                Als Mitarbeiter anmelden
              </button>
            </div>
          </div>

          {/* HR Login */}
          <div
            onClick={() => onSelectLogin('hr')}
            className="bg-white rounded-2xl shadow-xl p-8 cursor-pointer transform transition-all duration-200 hover:scale-105 hover:shadow-2xl border-2 border-transparent hover:border-blue-300 flex flex-col"
          >
            <div className="text-center flex flex-col h-full">
              <div className="bg-blue-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                <Users className="w-8 h-8 text-blue-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-4">HR Login</h2>
              <p className="text-gray-600 mb-6">
                Für HR-Mitarbeiter zur Verwaltung und Auswertung
              </p>
              <div className="space-y-3 text-sm text-gray-500 mb-8">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  <span>Mitarbeiterverwaltung</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  <span>Zeitauswertungen</span>
                </div>
                <div className="flex items-center gap-2">
                  <Building className="w-4 h-4" />
                  <span>Excel Import/Export</span>
                </div>
              </div>
              <button className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 transition-colors font-medium mt-auto">
                Als HR-Mitarbeiter anmelden
              </button>
            </div>
          </div>

          {/* Approver Login */}
          <div
            onClick={() => onSelectLogin('approver')}
            className="bg-white rounded-2xl shadow-xl p-8 cursor-pointer transform transition-all duration-200 hover:scale-105 hover:shadow-2xl border-2 border-transparent hover:border-blue-300 flex flex-col"
          >
            <div className="text-center flex flex-col h-full">
              <div className="bg-orange-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                <Building2 className="w-8 h-8 text-orange-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-4">Genehmiger Login</h2>
              <p className="text-gray-600 mb-6">
                Für externe Genehmiger zur Zeitkarten-Prüfung
              </p>
              <div className="space-y-3 text-sm text-gray-500 mb-8">
                <div className="flex items-center gap-2">
                  <CheckSquare className="w-4 h-4" />
                  <span>Zeitkarten prüfen</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  <span>Genehmigen oder ablehnen</span>
                </div>
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4" />
                  <span>Unternehmensbereich verwalten</span>
                </div>
              </div>
              <button className="w-full bg-orange-600 text-white py-3 px-6 rounded-lg hover:bg-orange-700 transition-colors font-medium mt-auto">
                Als Genehmiger anmelden
              </button>
            </div>
          </div>
        </div>

        <div className="text-center mt-8 text-gray-500 text-sm space-y-2">
          <p>© 2025 Personalway - Digitale Zeiterfassung</p>
          <div className="flex items-center justify-center gap-4">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowAGB(true);
              }}
              className="hover:text-blue-600 transition-colors underline"
            >
              AGB
            </button>
            <span>|</span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowDatenschutz(true);
              }}
              className="hover:text-blue-600 transition-colors underline"
            >
              Datenschutz
            </button>
            <span>|</span>
            <a
              href="mailto:info@personalway.de"
              className="hover:text-blue-600 transition-colors underline"
            >
              Kontakt
            </a>
          </div>
        </div>
      </div>
    </div>
    </>
  );
};