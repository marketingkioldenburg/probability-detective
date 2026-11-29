# Prüf- und Änderungsprotokoll

## 2026-11-29 – Codex

Ausgangscommit: `04e5158f02eabbd013c63eab0a72cdaa96faf1d2`.

Nachgewiesene Fehler: Unvollständige Wahrscheinlichkeiten konnten als fair erklärt werden; negative Werte wurden still begrenzt. Simulationen normalisierten ungültige Regeln und widersprachen dadurch den angezeigten Erwartungswerten. Leere Regeln verursachten einen unbeabsichtigten TypeError. Unendliche Punkte wurden nicht abgewiesen. Editierbare Ergebnisnamen wurden als HTML ausgegeben.

Reparatur: Explizite Modellgültigkeit einschließlich endlicher Werte, Wahrscheinlichkeitsgrenzen und Summe 1; ungültige Modelle weder als fair ausgeben noch simulieren oder als bearbeitet abschließen. Ergebnisnamen als Text maskieren. Keine neue Produktfunktion.

Prüfung: `npm test`: 34 bestehende Modellprüfungen und 7 neue Regressionstests bestanden. Die 7 neuen Fälle schlugen gegen den Ausgangscode fehl. UI-Funktionen mit dem tatsächlichen Anwendungscode in Node VM und DOM-Fixtures geprüft, keine Browserprüfung. `node --check js/app.js`, `node --check js/probability.js` und `git diff --check` bestanden. Keine Aussage über vollständige Bedienbarkeit, Barrierefreiheit oder Veröffentlichungstauglichkeit.
