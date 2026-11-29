# Prüf- und Änderungsprotokoll

## 2026-11-29 – Codex

Ausgangscommit: `e9d8f7538f3e0eb6cb29afd3b90ba8757ec94099`.

Befunde und Reparaturen:

- Graph-/Sampling-Prüfungen ließen nach früheren richtigen Antworten teilweise den Weiter-Knopf freigeschaltet. Frühe Rückgaben bei unvollständigen Antworten ließen außerdem alte Gültigkeitsflags stehen. Jede erneute Prüfung setzt den aktuellen Prüfstatus zunächst zurück. Weiter-Ereignishandler prüfen dieselben fachlichen Voraussetzungen wie die Abschlussknöpfe.
- Gespeicherte Notizen wie `[null]` brachen die Darstellung ab; beim Start wurde das irreführend als Datensatz-Ladefehler gemeldet. Nur Notizen mit Text und Zeitstempel übernehmen, auf die vorhandene Obergrenze von 40 begrenzen. Gespeicherte Abschlusswerte müssen echte boolesche `true` sein.

Prüfung: `node tests/test-domain.js`: 33 bestehende Prüfungen bestanden. `node tests/test-ui-regressions.cjs`: 12 Prüfungen bestanden, einschließlich erlaubter Weiter-Abläufe sowie richtig-dann-falsch beim Graphen. Die ersten 8 Fehlerfälle scheiterten vor der Reparatur. Tatsächlichen Anwendungscode in Node VM mit DOM-Fixtures und lokalem Graph-Datensatz ausgeführt. `node --check js/app.js` und `git diff --check` bestanden.

Grenzen: Keine Browser-, visuelle oder Barrierefreiheitsprüfung. Keine vollständige Prüfung der Lehrinhalte und keine allgemeine Veröffentlichungsfreigabe. Lokaler Fortschritt ist weiterhin durch den Nutzer editierbar und kein manipulationssicherer Leistungsnachweis.
