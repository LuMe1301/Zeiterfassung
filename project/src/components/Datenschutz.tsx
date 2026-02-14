import React from 'react';
import { X, Shield } from 'lucide-react';

interface DatenschutzProps {
  onClose: () => void;
}

export const Datenschutz: React.FC<DatenschutzProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="bg-green-100 w-12 h-12 rounded-full flex items-center justify-center">
              <Shield className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-800">Datenschutzerklärung</h2>
              <p className="text-sm text-gray-500">TimeTracker Pro - Personalway</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-6 text-gray-700">
          <section>
            <h3 className="text-xl font-bold text-gray-800 mb-3">1. Datenschutz auf einen Blick</h3>
            <h4 className="font-semibold text-gray-800 mb-2">Allgemeine Hinweise</h4>
            <p className="mb-3">
              Die folgenden Hinweise geben einen einfachen Überblick darüber, was mit Ihren personenbezogenen Daten
              passiert, wenn Sie unsere Software nutzen. Personenbezogene Daten sind alle Daten, mit denen Sie
              persönlich identifiziert werden können.
            </p>
            <h4 className="font-semibold text-gray-800 mb-2">Datenerfassung in unserer Software</h4>
            <p className="mb-2">
              <strong>Wer ist verantwortlich für die Datenerfassung?</strong><br />
              Die Datenverarbeitung erfolgt durch den Betreiber der Software. Die Kontaktdaten finden Sie im Impressum.
            </p>
            <p className="mb-2">
              <strong>Wie erfassen wir Ihre Daten?</strong><br />
              Ihre Daten werden zum einen dadurch erhoben, dass Sie uns diese mitteilen. Hierbei kann es sich z.B.
              um Ihre Arbeitszeitdaten handeln, die Sie in die Software eingeben.
            </p>
            <p>
              Andere Daten werden automatisch beim Nutzen der Software durch unsere IT-Systeme erfasst. Das sind vor
              allem technische Daten (z.B. verwendeter Browser, Uhrzeit des Zugriffs).
            </p>
          </section>

          <section>
            <h3 className="text-xl font-bold text-gray-800 mb-3">2. Verantwortlicher</h3>
            <p className="mb-2">
              Verantwortlicher im Sinne der Datenschutz-Grundverordnung (DSGVO) ist:
            </p>
            <p className="mb-2">
              <strong>Personalway GmbH</strong><br />
              Digitale Zeiterfassung<br />
              E-Mail: datenschutz@personalway.de<br />
              Telefon: +49 (0) 123 456789
            </p>
          </section>

          <section>
            <h3 className="text-xl font-bold text-gray-800 mb-3">3. Welche Daten erfassen wir?</h3>
            <h4 className="font-semibold text-gray-800 mb-2">Stammdaten</h4>
            <ul className="list-disc list-inside space-y-1 ml-4 mb-3">
              <li>Personalnummer</li>
              <li>Vor- und Nachname</li>
              <li>E-Mail-Adresse</li>
              <li>Abteilung und Position</li>
              <li>Eintrittsdatum</li>
              <li>Vertragsart (Vollzeit/Teilzeit)</li>
              <li>Wöchentliche Arbeitsstunden</li>
            </ul>
            <h4 className="font-semibold text-gray-800 mb-2">Arbeitszeitdaten</h4>
            <ul className="list-disc list-inside space-y-1 ml-4 mb-3">
              <li>Tägliche Arbeitsstunden</li>
              <li>Überstunden</li>
              <li>Urlaubstage</li>
              <li>Krankheitstage</li>
              <li>Weitere Abwesenheiten</li>
              <li>Zeitstempel für Erfassung und Änderungen</li>
            </ul>
            <h4 className="font-semibold text-gray-800 mb-2">Technische Daten</h4>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>IP-Adresse</li>
              <li>Browser-Typ und -Version</li>
              <li>Betriebssystem</li>
              <li>Zugriffsdatum und -uhrzeit</li>
            </ul>
          </section>

          <section>
            <h3 className="text-xl font-bold text-gray-800 mb-3">4. Zweck der Datenverarbeitung</h3>
            <p className="mb-2">Wir verarbeiten Ihre personenbezogenen Daten zu folgenden Zwecken:</p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Erfüllung arbeitsvertraglicher Pflichten</li>
              <li>Arbeitszeiterfassung gemäß gesetzlicher Vorgaben</li>
              <li>Lohn- und Gehaltsabrechnung</li>
              <li>Urlaubsverwaltung</li>
              <li>Statistische Auswertungen</li>
              <li>Gewährleistung der IT-Sicherheit</li>
              <li>Verbesserung unserer Software</li>
            </ul>
          </section>

          <section>
            <h3 className="text-xl font-bold text-gray-800 mb-3">5. Rechtsgrundlagen</h3>
            <p className="mb-2">
              Die Verarbeitung Ihrer personenbezogenen Daten erfolgt auf Grundlage folgender Rechtsgrundlagen:
            </p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li><strong>Art. 6 Abs. 1 lit. b DSGVO</strong> - Vertragserfüllung</li>
              <li><strong>Art. 6 Abs. 1 lit. c DSGVO</strong> - Erfüllung rechtlicher Verpflichtungen</li>
              <li><strong>Art. 6 Abs. 1 lit. f DSGVO</strong> - Berechtigte Interessen</li>
              <li><strong>§ 26 BDSG</strong> - Beschäftigtendatenschutz</li>
            </ul>
          </section>

          <section>
            <h3 className="text-xl font-bold text-gray-800 mb-3">6. Speicherdauer</h3>
            <p className="mb-2">
              Ihre personenbezogenen Daten werden nur so lange gespeichert, wie dies zur Erfüllung der
              beschriebenen Zwecke erforderlich ist oder gesetzliche Aufbewahrungsfristen bestehen.
            </p>
            <p className="mb-2">
              <strong>Arbeitszeitdaten:</strong> 2 Jahre nach Ende des Arbeitsverhältnisses
            </p>
            <p className="mb-2">
              <strong>Lohnabrechnungsdaten:</strong> 10 Jahre gemäß HGB/AO
            </p>
            <p>
              Nach Ablauf der Aufbewahrungsfristen werden die Daten routinemäßig gelöscht.
            </p>
          </section>

          <section>
            <h3 className="text-xl font-bold text-gray-800 mb-3">7. Empfänger der Daten</h3>
            <p className="mb-2">
              Innerhalb unseres Unternehmens haben nur die Personen Zugriff auf Ihre Daten, die diese zur
              Erfüllung ihrer Aufgaben benötigen (z.B. HR-Mitarbeiter, Vorgesetzte).
            </p>
            <p className="mb-2">
              Wir geben Ihre Daten nur an Dritte weiter, wenn:
            </p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Sie ausdrücklich eingewilligt haben</li>
              <li>Dies zur Vertragserfüllung erforderlich ist</li>
              <li>Eine gesetzliche Verpflichtung besteht</li>
              <li>Es zur Geltendmachung von Rechtsansprüchen erforderlich ist</li>
            </ul>
          </section>

          <section>
            <h3 className="text-xl font-bold text-gray-800 mb-3">8. Datensicherheit</h3>
            <p className="mb-2">
              Wir setzen technische und organisatorische Sicherheitsmaßnahmen ein, um Ihre Daten gegen
              zufällige oder vorsätzliche Manipulationen, Verlust, Zerstörung oder den Zugriff unberechtigter
              Personen zu schützen.
            </p>
            <h4 className="font-semibold text-gray-800 mb-2">Unsere Sicherheitsmaßnahmen umfassen:</h4>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>SSL/TLS-Verschlüsselung für die Datenübertragung</li>
              <li>Verschlüsselte Datenspeicherung</li>
              <li>Regelmäßige Sicherheits-Updates</li>
              <li>Zugriffsbeschränkungen und Berechtigungskonzepte</li>
              <li>Firewall und Intrusion Detection Systeme</li>
              <li>Regelmäßige Backups</li>
              <li>Physische Sicherheit der Rechenzentren</li>
            </ul>
          </section>

          <section>
            <h3 className="text-xl font-bold text-gray-800 mb-3">9. Ihre Rechte</h3>
            <p className="mb-2">Sie haben folgende Rechte bezüglich Ihrer personenbezogenen Daten:</p>
            <ul className="list-disc list-inside space-y-1 ml-4 mb-3">
              <li><strong>Auskunftsrecht (Art. 15 DSGVO):</strong> Sie können Auskunft über Ihre gespeicherten Daten verlangen</li>
              <li><strong>Berichtigungsrecht (Art. 16 DSGVO):</strong> Sie können die Berichtigung unrichtiger Daten verlangen</li>
              <li><strong>Löschungsrecht (Art. 17 DSGVO):</strong> Sie können die Löschung Ihrer Daten verlangen</li>
              <li><strong>Einschränkung der Verarbeitung (Art. 18 DSGVO):</strong> Sie können die Einschränkung der Verarbeitung verlangen</li>
              <li><strong>Datenübertragbarkeit (Art. 20 DSGVO):</strong> Sie können Ihre Daten in einem strukturierten Format erhalten</li>
              <li><strong>Widerspruchsrecht (Art. 21 DSGVO):</strong> Sie können der Verarbeitung widersprechen</li>
            </ul>
            <p className="mb-2">
              Zur Ausübung Ihrer Rechte wenden Sie sich bitte an:
            </p>
            <p>
              <strong>E-Mail:</strong> datenschutz@personalway.de
            </p>
          </section>

          <section>
            <h3 className="text-xl font-bold text-gray-800 mb-3">10. Beschwerderecht</h3>
            <p className="mb-2">
              Sie haben das Recht, sich bei einer Datenschutz-Aufsichtsbehörde über die Verarbeitung Ihrer
              personenbezogenen Daten durch uns zu beschweren.
            </p>
            <p>
              Die zuständige Aufsichtsbehörde ist die Datenschutzbehörde des Bundeslandes, in dem unser
              Unternehmen seinen Sitz hat.
            </p>
          </section>

          <section>
            <h3 className="text-xl font-bold text-gray-800 mb-3">11. Hosting und Server-Standort</h3>
            <p className="mb-2">
              Unsere Software wird auf Servern innerhalb der Europäischen Union gehostet. Wir arbeiten mit
              zertifizierten Rechenzentren zusammen, die höchste Sicherheitsstandards erfüllen.
            </p>
            <p>
              Eine Übermittlung Ihrer Daten in Drittländer außerhalb der EU findet nicht statt.
            </p>
          </section>

          <section>
            <h3 className="text-xl font-bold text-gray-800 mb-3">12. Cookies und Tracking</h3>
            <p className="mb-2">
              Unsere Software verwendet technisch notwendige Cookies, um die Funktionalität sicherzustellen.
              Diese Cookies speichern keine personenbezogenen Daten und werden nach Ende Ihrer Sitzung gelöscht.
            </p>
            <p>
              Wir setzen keine Tracking-Tools oder Analyse-Software ein, die Ihr Nutzungsverhalten aufzeichnet.
            </p>
          </section>

          <section>
            <h3 className="text-xl font-bold text-gray-800 mb-3">13. Änderungen der Datenschutzerklärung</h3>
            <p className="mb-2">
              Wir behalten uns vor, diese Datenschutzerklärung anzupassen, um sie an geänderte Rechtslagen oder
              bei Änderungen unserer Software anzupassen.
            </p>
            <p>
              Die jeweils aktuelle Datenschutzerklärung ist in der Software jederzeit abrufbar.
            </p>
          </section>

          <section className="border-t border-gray-200 pt-4 mt-8">
            <p className="text-sm text-gray-600">
              <strong>Personalway GmbH</strong><br />
              Digitale Zeiterfassung<br />
              Stand: Februar 2026<br />
              Version 1.0
            </p>
          </section>
        </div>

        <div className="border-t border-gray-200 p-4 bg-gray-50 rounded-b-2xl">
          <button
            onClick={onClose}
            className="w-full bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition-colors font-medium"
          >
            Schließen
          </button>
        </div>
      </div>
    </div>
  );
};
