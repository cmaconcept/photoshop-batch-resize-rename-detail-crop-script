# Kom i gang

Denne guide forklarer, hvordan du bruger Photoshop-scriptet til batch-behandling af billeder, herunder resize, omdøbning og generering af detailudsnit.

## 1. Det skal du bruge

Før du går i gang, skal du have:

- Adobe Photoshop
- scriptfilen: `batch_resize_rename_details.jsx`
- en mappe med dine kildebilleder
- adgang til at skrive filer til en outputmappe

Photoshop understøtter kørsel af scripts via **File > Scripts > Browse**, og Adobe dokumenterer dette som en standardmetode til at køre scripts, der ligger uden for Photoshops egen scripts-mappe.

## 2. Klargør dine filer

Scriptet er afhængigt af filnavnenes struktur.

Dine kildefiler bør følge denne navngivning:

`produkt_farve_view.ext`

Eksempler:

- `nova_sofa_sand_front.jpg`
- `nova_sofa_sand_side.jpg`
- `nova_sofa_sand_miljo.jpg`

Hvis filnavnet ikke kan opdeles i mindst:

- produkt
- farve
- view

så bliver filen sprunget over.

## 3. Gennemgå scriptets konfiguration

Åbn `batch_resize_rename_details.jsx` i en teksteditor.

Gennemgå `CONFIG`-sektionen øverst i filen.

Vær især opmærksom på:

- `outputFormat`
- `jpgQuality`
- `formats`
- `environmentViews`
- `detailCrops`
- `overwriteExisting`

## 4. Åbn Photoshop

Start Adobe Photoshop.

## 5. Kør scriptet

Gå til:

`File > Scripts > Browse...`

Vælg derefter:

`batch_resize_rename_details.jsx`

## 6. Vælg inputmappe

Når Photoshop spørger, vælger du den mappe, der indeholder dine kildebilleder.

Scriptet gennemgår mappen rekursivt, inklusive undermapper.

## 7. Vælg outputmappe

Når Photoshop spørger, vælger du den mappe, hvor de færdige filer skal gemmes.

Hvis `createFormatSubfolders` er aktiveret, opretter scriptet en undermappe for hvert outputformat.

## 8. Vent til behandlingen er færdig

Scriptet åbner hver fil, behandler den og eksporterer de konfigurerede versioner.

For miljøbilleder laver det også detailudsnit.

Når processen er færdig, viser Photoshop en besked.

## 9. Kontroller resultatet

Åbn outputmappen og kontrollér:

- filnavne
- billedmål
- crop-resultater
- `batch_log.txt`

## 10. Test før fuld produktion

Før du kører hele billedbiblioteket igennem, bør du altid teste på et mindre udsnit.

Et godt testudvalg er:

- ét almindeligt produktbillede
- ét miljøbillede
- én fil med et andet formatforhold
- én PSD- eller TIFF-fil, hvis de indgår i dit workflow

## 11. Typiske kontrolpunkter

Efter første testkørsel bør du kontrollere:

- Er filnavnene korrekte?
- Er målene korrekte?
- Beskæres billederne korrekt?
- Laver miljøbillederne detailudsnit?
- Ser farverne rigtige ud efter profilkonvertering?
- Bliver nogle filer sprunget over uden grund?

## 12. Sikker produktionspraksis

Til rigtig produktion anbefales det, at du:

- beholder backup af originalfilerne
- eksporterer til en tom outputmappe
- slår overwrite fra, hvis nødvendigt
- gennemgår logfilen efter hver kørsel

## 13. Hvis noget går galt

Start med at kontrollere:

- filnavnenes struktur
- `CONFIG`-sektionen
- skriveadgang til outputmappen
- `batch_log.txt`

Hvis detailudsnit ikke bliver genereret, så kontrollér at view-navnet findes i:

```javascript
environmentViews
```

Hvis outputnavnene er forkerte, så gennemgå:

```javascript
outputPattern
detailPattern
parseFilename()
```
