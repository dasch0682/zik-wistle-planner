# U5 : notation des notes selon la langue

Conversion à l'affichage seulement (`displayNote`, `src/ui/i18n.ts`, exposée par `Messages.noteName`). Projet JSON et XML gardent les noms WIDesigner.

- FR : DO RÉ MI FA SOL LA SI avec ♯ ♭ ♮. EN : lettres avec ♯ ♭ ♮ (liste des tonalités comprise : « B♭3 »).
- Affiché à travers la conversion : liste des tonalités, phrase sur l'accord visé, tableau d'accord, panneaux optimisation et calibration (cellules et libellés accessibles).
- Nom reconnu : lettre A à G, altération (`#`, `##`, `b`, `bb`, `-nat`), chiffre d'octave facultatif. Tout le reste s'affiche tel quel (« high D », « E5 open »).
- Champ de nom modifiable : affiche la forme convertie ; enregistre à la validation (`change`) le texte tapé, sans le transformer. Entrer et sortir sans modifier ne touche pas la donnée.

## À réviser
- Un nom tapé en français (« RÉ ») est gardé tel quel : il reste « RÉ » en anglais et dans le XML exporté.
- Retoucher un nom affiché (« DO♯ ») enregistre le nouveau texte, symboles compris, à la place du nom WIDesigner.
- Le chiffre d'octave d'un nom importé est gardé (« D5 » donne « RÉ5 ») : numérotation scientifique, différente de la numérotation française.
- Noms composés des fichiers WIDesigner (« low D », « hi C-nat ») : non convertis.
- Non vérifié au navigateur.
