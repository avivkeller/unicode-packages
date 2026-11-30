# cldr-transliterate

## 1.3.0

### Minor Changes

- 04f62b7: Add the inverses CLDR defines for its transforms to Latin: `Latin-Arabic`, `Latin-Armenian`, `Latin-Bengali`, `Latin-Bopomofo`, `Latin-Cyrillic`, `Latin-Devanagari`, `Latin-Ethiopic`, `Latin-Georgian`, `Latin-Greek`, `Latin-Gujarati`, `Latin-Gurmukhi`, `Latin-Hangul`, `Latin-Hebrew`, `Latin-Hiragana`, `Latin-Kannada`, `Latin-Katakana`, `Latin-Malayalam`, `Latin-Oriya`, `Latin-Syriac`, `Latin-Tamil`, `Latin-Telugu`, `Latin-Thaana` and `Latin-Thai`, each also a function of its own, such as `latinToCyrillic`.

## 1.2.0

### Minor Changes

- 82d75d7: The default export is now the main function of the package, callable directly, with every named export as a property.

## 1.1.0

### Minor Changes

- 26574bd: Apply the normalization steps of transforms with `unicode-normalize` rather than the JavaScript engine.
