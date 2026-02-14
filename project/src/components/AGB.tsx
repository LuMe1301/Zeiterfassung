import React from 'react';
import { X, FileText } from 'lucide-react';

interface AGBProps {
  onClose: () => void;
}

export const AGB: React.FC<AGBProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="bg-blue-100 w-12 h-12 rounded-full flex items-center justify-center">
              <FileText className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-800">Allgemeine Geschäftsbedingungen</h2>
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
            <h3 className="text-xl font-bold text-gray-800 mb-3">1. Geltungsbereich</h3>
            <p className="mb-2">
              Diese Allgemeinen Geschäftsbedingungen (AGB) gelten für die Nutzung der Software "TimeTracker Pro"
              (nachfolgend "Software" genannt) der Personalway GmbH (nachfolgend "Anbieter" genannt).
            </p>
            <p>
              Die Software dient der digitalen Arbeitszeiterfassung und wird als webbasierte Anwendung
              zur Verfügung gestellt. Mit der Nutzung der Software erklärt sich der Kunde mit diesen AGB einverstanden.
            </p>
          </section>

          <section>
            <h3 className="text-xl font-bold text-gray-800 mb-3">2. Vertragsgegenstand und Leistungsumfang</h3>
            <p className="mb-2">
              Der Anbieter stellt dem Kunden eine cloudbasierte Softwarelösung zur Arbeitszeiterfassung bereit.
              Die Software umfasst insbesondere folgende Funktionen:
            </p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Erfassung von Arbeitszeiten durch Mitarbeiter</li>
              <li>Verwaltung von Urlaub, Krankheit und Abwesenheiten</li>
              <li>Genehmigungsprozesse für Zeitkarten</li>
              <li>Auswertungen und Reports für HR-Mitarbeiter</li>
              <li>Import und Export von Mitarbeiterdaten</li>
              <li>Verwaltung von Mitarbeiterstammdaten</li>
            </ul>
          </section>

          <section>
            <h3 className="text-xl font-bold text-gray-800 mb-3">3. Nutzungsrechte</h3>
            <p className="mb-2">
              Der Anbieter räumt dem Kunden ein nicht ausschließliches, nicht übertragbares Recht zur Nutzung
              der Software für die Dauer der Vertragslaufzeit ein.
            </p>
            <p className="mb-2">
              Die Software darf ausschließlich für eigene geschäftliche Zwecke genutzt werden. Eine Weitergabe
              der Zugangsdaten an Dritte ist nicht gestattet.
            </p>
            <p>
              Der Kunde ist nicht berechtigt, die Software zu vervielfältigen, zu bearbeiten, zu dekompilieren
              oder in sonstiger Weise zu verändern.
            </p>
          </section>

          <section>
            <h3 className="text-xl font-bold text-gray-800 mb-3">4. Pflichten des Kunden</h3>
            <p className="mb-2">Der Kunde verpflichtet sich:</p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Die Software nur im Rahmen der geltenden Gesetze zu nutzen</li>
              <li>Zugangsdaten vertraulich zu behandeln und vor unbefugtem Zugriff zu schützen</li>
              <li>Den Anbieter unverzüglich über missbräuchliche Nutzung zu informieren</li>
              <li>Regelmäßig Sicherungskopien der eingegebenen Daten zu erstellen</li>
              <li>Die Software nicht für rechtswidrige Zwecke zu verwenden</li>
              <li>Die Systemressourcen nicht durch übermäßige Nutzung zu belasten</li>
            </ul>
          </section>

          <section>
            <h3 className="text-xl font-bold text-gray-800 mb-3">5. Verfügbarkeit und Wartung</h3>
            <p className="mb-2">
              Der Anbieter strebt eine Verfügbarkeit der Software von 99% im Jahresmittel an. Hiervon ausgenommen
              sind Wartungsarbeiten, höhere Gewalt und Störungen, die außerhalb des Einflussbereichs des Anbieters liegen.
            </p>
            <p className="mb-2">
              Geplante Wartungsarbeiten werden nach Möglichkeit außerhalb der üblichen Geschäftszeiten durchgeführt
              und dem Kunden rechtzeitig angekündigt.
            </p>
            <p>
              Der Anbieter ist berechtigt, die Software weiterzuentwickeln und Aktualisierungen durchzuführen.
            </p>
          </section>

          <section>
            <h3 className="text-xl font-bold text-gray-800 mb-3">6. Datenschutz und Datensicherheit</h3>
            <p className="mb-2">
              Der Anbieter verarbeitet personenbezogene Daten im Auftrag des Kunden gemäß den Bestimmungen der
              Datenschutz-Grundverordnung (DSGVO) und des Bundesdatenschutzgesetzes (BDSG).
            </p>
            <p className="mb-2">
              Der Kunde bleibt Verantwortlicher im Sinne der DSGVO für die in der Software verarbeiteten
              personenbezogenen Daten. Der Anbieter tritt als Auftragsverarbeiter auf.
            </p>
            <p className="mb-2">
              Die Daten werden auf Servern innerhalb der Europäischen Union gespeichert und durch technische
              und organisatorische Maßnahmen gegen unbefugten Zugriff geschützt.
            </p>
            <p>
              Details zum Datenschutz sind in der separaten Datenschutzerklärung geregelt.
            </p>
          </section>

          <section>
            <h3 className="text-xl font-bold text-gray-800 mb-3">7. Haftung</h3>
            <p className="mb-2">
              Der Anbieter haftet unbeschränkt für Schäden aus der Verletzung des Lebens, des Körpers oder der
              Gesundheit sowie für Schäden, die auf einer vorsätzlichen oder grob fahrlässigen Pflichtverletzung
              des Anbieters beruhen.
            </p>
            <p className="mb-2">
              Für leicht fahrlässige Pflichtverletzungen haftet der Anbieter nur bei Verletzung wesentlicher
              Vertragspflichten. Die Haftung ist in diesem Fall auf den vertragstypischen, vorhersehbaren Schaden begrenzt.
            </p>
            <p>
              Der Kunde ist für die Sicherung seiner Daten selbst verantwortlich. Der Anbieter übernimmt keine
              Haftung für Datenverluste, soweit diese auf unterlassene Datensicherung des Kunden zurückzuführen sind.
            </p>
          </section>

          <section>
            <h3 className="text-xl font-bold text-gray-800 mb-3">8. Vergütung und Zahlungsbedingungen</h3>
            <p className="mb-2">
              Die Vergütung für die Nutzung der Software richtet sich nach der gewählten Lizenzform und der
              Anzahl der Nutzer. Die Preise werden in der jeweiligen Leistungsbeschreibung bzw. im Angebot ausgewiesen.
            </p>
            <p className="mb-2">
              Alle Preise verstehen sich zuzüglich der gesetzlichen Mehrwertsteuer.
            </p>
            <p>
              Rechnungen sind innerhalb von 14 Tagen nach Rechnungsdatum ohne Abzug zu zahlen.
            </p>
          </section>

          <section>
            <h3 className="text-xl font-bold text-gray-800 mb-3">9. Vertragslaufzeit und Kündigung</h3>
            <p className="mb-2">
              Der Vertrag wird für die vereinbarte Mindestlaufzeit geschlossen und verlängert sich automatisch
              um jeweils einen weiteren Monat, sofern nicht eine Partei mit einer Frist von einem Monat zum
              Monatsende kündigt.
            </p>
            <p className="mb-2">
              Das Recht zur außerordentlichen Kündigung aus wichtigem Grund bleibt unberührt.
            </p>
            <p>
              Kündigungen bedürfen der Textform (E-Mail ausreichend).
            </p>
          </section>

          <section>
            <h3 className="text-xl font-bold text-gray-800 mb-3">10. Datenexport bei Vertragsende</h3>
            <p className="mb-2">
              Nach Vertragsende stellt der Anbieter dem Kunden seine Daten für einen Zeitraum von 30 Tagen
              zum Download im gängigen Format (CSV/Excel) zur Verfügung.
            </p>
            <p>
              Nach Ablauf dieser Frist werden die Daten unwiderruflich gelöscht.
            </p>
          </section>

          <section>
            <h3 className="text-xl font-bold text-gray-800 mb-3">11. Änderungen der AGB</h3>
            <p className="mb-2">
              Der Anbieter ist berechtigt, diese AGB mit Wirkung für die Zukunft zu ändern, sofern dies zur
              Anpassung an geänderte Rechtslagen, technische Entwicklungen oder Marktgegebenheiten erforderlich ist.
            </p>
            <p>
              Änderungen werden dem Kunden mindestens vier Wochen vor ihrem Inkrafttreten per E-Mail mitgeteilt.
              Widerspricht der Kunde nicht innerhalb von vier Wochen nach Zugang der Änderungsmitteilung, gelten
              die geänderten AGB als angenommen.
            </p>
          </section>

          <section>
            <h3 className="text-xl font-bold text-gray-800 mb-3">12. Schlussbestimmungen</h3>
            <p className="mb-2">
              Es gilt deutsches Recht unter Ausschluss des UN-Kaufrechts.
            </p>
            <p className="mb-2">
              Erfüllungsort und ausschließlicher Gerichtsstand für alle Streitigkeiten aus diesem Vertrag ist
              der Sitz des Anbieters, sofern der Kunde Kaufmann, juristische Person des öffentlichen Rechts oder
              öffentlich-rechtliches Sondervermögen ist.
            </p>
            <p className="mb-2">
              Sollten einzelne Bestimmungen dieser AGB unwirksam sein oder werden, berührt dies die Wirksamkeit
              der übrigen Bestimmungen nicht.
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
            className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            Schließen
          </button>
        </div>
      </div>
    </div>
  );
};
