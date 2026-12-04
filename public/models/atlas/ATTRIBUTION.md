# Anatomy Studio model sources

The named meshes are derived from Z-Anatomy, Models of human anatomy:
https://github.com/Z-Anatomy/Models-of-human-anatomy

Z-Anatomy is distributed under Creative Commons Attribution-ShareAlike 4.0:
https://creativecommons.org/licenses/by-sa/4.0/

Underlying anatomy includes BodyParts3D, © The Database Center for Life Science.
Retained source notices and provenance are in ../ATTRIBUTION.md and ../LICENSE-source.txt.
These derivative atlas files retain the source license.

VedaShield changes: glTF conversion, coordinate normalization, per-structure polygon
reduction, named mesh identifiers, and material styling. The manifest records mesh
counts, hashes and excluded structures. Restricted or uncertain source structures
were excluded during export. The vessel layer contains grouped structures, so not
every vessel branch is separately selectable.

Latin labels use exact normalized English-name matches against the supplied
Z-Anatomy TA2.csv. Unmatched structures display their clinical source name rather
than a generated Latin translation. Laterality appears in the English name.

These exports contain no source texture maps. They are simplified generic anatomy,
not a complete surgical atlas, patient-specific imaging, or diagnostic data.
