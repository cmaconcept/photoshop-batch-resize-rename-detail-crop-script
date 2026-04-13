# Photoshop Batch Resize, Rename, and Detail Crop Script
#

A production-oriented Adobe Photoshop script for batch processing product images.

This script automates four repetitive tasks in one pass:

1. Recursively scans an input folder for supported image files
2. Exports each source image into one or more predefined output formats
3. Renames exported files using a strict naming pattern
4. Creates additional detail crops from environment images and exports those as well

The script is written as a classic Photoshop `.jsx` script for use with Adobe Photoshop scripting. Photoshop supports running scripts from **File > Scripts > Browse**, which makes this approach practical for batch workflows without building a full plugin. Adobe also documents that UXP is the newer extensibility model, while legacy extensibility remains supported.  
See Adobe references at the bottom of this document.

---

## What the script does

For each supported file found in the selected input folder, the script:

- opens the file in Photoshop
- converts it to RGB if needed
- attempts to convert the document to sRGB if enabled
- exports one copy for each configured output format
- applies one of three resize modes:
  - `fit`
  - `fillCrop`
  - `stretch`
- applies a strict filename pattern to each exported file
- creates additional detail crops if the file is identified as an environment image
- writes a processing log to `batch_log.txt`

---

## Supported input formats

The script currently accepts the following input extensions:

- `.jpg`
- `.jpeg`
- `.png`
- `.tif`
- `.tiff`
- `.psd`

These are controlled in the `CONFIG.allowedExtensions` array.

---

## Output formats

The script currently supports export to:

- JPEG
- PNG

This is controlled by:

- `CONFIG.outputFormat`
- `CONFIG.jpgQuality`
- `CONFIG.pngCompression`

> Note: In the current script, PNG compression is defined in the config object, but the actual save routine uses Photoshop's `PNGSaveOptions()` without applying a custom compression level. This means PNG export works, but the compression setting is not actively used by the current implementation.

---

## Current workflow

### Step 1: Select input folder

When the script starts, Photoshop prompts the user to choose an input folder.

The script then scans that folder recursively, including subfolders, for supported file types.

### Step 2: Select output folder

The user is then prompted to choose an output folder.

The script writes processed files into this folder, optionally grouped into subfolders by export format.

### Step 3: Parse filename metadata

The script expects the source filename to follow this structure:

`product_color_view.ext`

or

`brand_product_color_view.ext`

If more than three underscore-separated segments exist, the script treats:

- the last segment as `view`
- the second-last segment as `color`
- everything before those as `product`

#### Example

Source file:

`nova_sofa_sand_miljo.jpg`

Parsed as:

- `product`: `nova_sofa`
- `color`: `sand`
- `view`: `miljo`

If the filename cannot be parsed into at least three underscore-separated parts, the file is skipped and logged.

### Step 4: Export standard formats

For each source file, the script exports one file per configured format preset.

The current defaults are:

- `web`: `2000 x 2500`, `fillCrop`
- `square`: `2000 x 2000`, `fillCrop`
- `thumb`: `1080 x 1350`, `fillCrop`

### Step 5: Create detail crops for environment images

If the parsed `view` matches one of the configured environment views, the script also creates detail crops.

Current environment view names:

- `miljo`
- `environment`
- `lifestyle`
- `scene`

For each environment image, the script currently creates three predefined relative crops:

- `detail01`
- `detail02`
- `detail03`

Each crop is then exported in every configured output format.

### Step 6: Write log file

A text file named `batch_log.txt` is written to the output root folder.

The log records:

- successful exports
- successful detail exports
- skipped files
- processing errors

---

## Resize modes

The script supports three resize strategies.

### `fit`

Resizes the image to fit inside the target box without cropping.

The full image remains visible.

### `fillCrop`

Resizes the image so the entire target area is filled, then center-crops to exact dimensions.

This is the current default for all configured output presets.

### `stretch`

Forces the image to the exact output width and height.

This can distort the image if the aspect ratio changes.

---

## Naming logic

The script builds output filenames from configurable naming patterns.

### Standard export pattern

```text
{product}_{color}_{view}_{formatName}
```

### Detail export pattern

```text
{product}_{color}_{view}_detail{detailNo}_{formatName}
```

### Example

If the source file is:

`nova_sofa_sand_miljo.jpg`

Then exported filenames may include:

- `nova_sofa_sand_miljo_web.jpg`
- `nova_sofa_sand_miljo_square.jpg`
- `nova_sofa_sand_miljo_thumb.jpg`
- `nova_sofa_sand_miljo_detail01_web.jpg`
- `nova_sofa_sand_miljo_detail02_square.jpg`
- `nova_sofa_sand_miljo_detail03_thumb.jpg`

### Normalization rules

The script normalizes generated names by:

- removing file extensions
- replacing spaces with underscores
- converting hyphens to underscores
- collapsing repeated underscores
- removing unsupported characters
- converting to lowercase if enabled

---

## Folder structure

### Input

The script can read files recursively from nested folders.

Example:

```text
input/
├── sand/
│   ├── nova_sofa_sand_front.jpg
│   ├── nova_sofa_sand_side.jpg
│   └── nova_sofa_sand_miljo.jpg
├── blue/
│   ├── nova_sofa_blue_front.jpg
│   └── nova_sofa_blue_miljo.jpg
```

### Output

If `createFormatSubfolders` is set to `true`, output is grouped by format preset:

```text
output/
├── web/
│   ├── nova_sofa_sand_front_web.jpg
│   ├── nova_sofa_sand_miljo_web.jpg
│   └── nova_sofa_sand_miljo_detail01_web.jpg
├── square/
│   ├── nova_sofa_sand_front_square.jpg
│   └── nova_sofa_sand_miljo_detail02_square.jpg
├── thumb/
│   ├── nova_sofa_sand_front_thumb.jpg
│   └── nova_sofa_sand_miljo_detail03_thumb.jpg
└── batch_log.txt
```

If `createFormatSubfolders` is set to `false`, all files are written directly to the output folder.

---

## Detail crop system

The current script defines detail crops as relative crop boxes using percentages of the original image size.

Each crop uses:

- `x`
- `y`
- `w`
- `h`

Values must be in the range `0..1`.

### Example

```javascript
{ name: "detail1", x: 0.12, y: 0.18, w: 0.32, h: 0.32 }
```

This means:

- start 12% from the left
- start 18% from the top
- crop 32% of the image width
- crop 32% of the image height

The script clamps crop boundaries to remain inside the source image.

> Important: The current crop system is static. It does not detect the subject, product edges, or focal points automatically. It always uses the configured relative crop coordinates.

---

## Configuration

All user-editable behavior is controlled in the `CONFIG` object near the top of the script.

### Output configuration

```javascript
outputFormat: "jpg",
jpgQuality: 10,
pngCompression: 6,
convertToSRGB: true,
flattenBeforeSave: true,
overwriteExisting: true
```

### Allowed source file types

```javascript
allowedExtensions: ["jpg", "jpeg", "png", "tif", "tiff", "psd"]
```

### Naming configuration

```javascript
naming: {
    separator: "_",
    lowercase: true,
    removeSpaces: true,
    outputPattern: "{product}_{color}_{view}_{formatName}",
    detailPattern: "{product}_{color}_{view}_detail{detailNo}_{formatName}"
}
```

### Environment image detection

```javascript
environmentViews: ["miljo", "environment", "lifestyle", "scene"]
```

### Export format presets

```javascript
formats: [
    { name: "web", width: 2000, height: 2500, mode: "fillCrop" },
    { name: "square", width: 2000, height: 2000, mode: "fillCrop" },
    { name: "thumb", width: 1080, height: 1350, mode: "fillCrop" }
]
```

### Detail crop presets

```javascript
detailCrops: [
    { name: "detail1", x: 0.12, y: 0.18, w: 0.32, h: 0.32 },
    { name: "detail2", x: 0.48, y: 0.22, w: 0.28, h: 0.28 },
    { name: "detail3", x: 0.30, y: 0.50, w: 0.30, h: 0.30 }
]
```

---

## Requirements

- Adobe Photoshop with scripting support
- A `.jsx` script file
- Source images named in a parseable underscore-based pattern
- Permission to read the source folder and write to the output folder

Photoshop currently documents script execution through **File > Scripts > Browse**, and it also documents script-trigger automation through **Script Events Manager**. Adobe also documents that UXP is the modern scripting path, while legacy extensibility remains available.  
See references below.

---

## Installation

1. Save the script file as:

   `batch_resize_rename_details.jsx`

2. Store it in any folder on your computer

3. Launch Adobe Photoshop

4. Run the script using:

   `File > Scripts > Browse...`

5. Select the `.jsx` file

Photoshop also supports placing scripts in the application's scripts folder so they appear directly under the Scripts menu, but using **Browse** is the simplest and most portable way to run this script.

---

## Usage

1. Prepare your source files
2. Ensure filenames follow the expected pattern
3. Open Photoshop
4. Run the script
5. Select the input folder
6. Select the output folder
7. Wait for processing to complete
8. Review the generated files and `batch_log.txt`

---

## Filename rules and recommendations

To avoid skipped files, use filenames that:

- use underscores consistently
- place the color in the second-last position
- place the view in the last position before the extension
- avoid unsupported punctuation

### Good examples

- `nova_sofa_sand_front.jpg`
- `nova_sofa_sand_side.jpg`
- `nova_sofa_sand_miljo.jpg`
- `oak_table_black_lifestyle.tif`

### Likely to fail parsing

- `nova sofa sand front.jpg`
- `sand-front.jpg`
- `image01.jpg`

---

## Error handling

The script logs rather than silently failing where possible.

### Files are skipped when

- the filename cannot be parsed into `product`, `color`, and `view`

### Errors may occur when

- the file is corrupted
- Photoshop cannot open the file
- the output folder is not writable
- a save operation fails
- a resize or crop operation fails

These errors are written to `batch_log.txt`.

---

## Limitations

This section is intentionally strict and only describes current behavior.

### 1. Static filename parsing

The parser assumes an underscore-based structure and does not support custom delimiters or advanced metadata extraction.

### 2. Static detail crops

The script does not use AI, edge detection, saliency detection, or subject recognition.

### 3. No per-view logic

The script treats all environment images the same way. It does not use different crop presets for different products, colors, or camera angles.

### 4. PNG compression value is not actively used

The config object contains `pngCompression`, but the current PNG save function does not apply that compression value.

### 5. No visual preview

The script runs as a batch process and does not provide a crop preview UI.

### 6. No rollback

If `overwriteExisting` is `true`, existing files may be replaced.

### 7. No duplicate detection beyond filename overwrite behavior

The script does not compare image content or identify semantic duplicates.

---

## Troubleshooting

### The script opens but nothing happens

Make sure Photoshop scripting is available and that the `.jsx` file is valid plain text.

### Files are skipped

Check whether filenames contain at least three underscore-separated parts.

Example required structure:

`product_color_view.ext`

### Detail crops are not created

Make sure the source filename ends with a recognized environment view such as:

- `miljo`
- `environment`
- `lifestyle`
- `scene`

### Output looks cropped incorrectly

Review:

- `CONFIG.formats`
- `mode`
- `CONFIG.detailCrops`

### Output names are wrong

Review:

- `parseFilename()`
- `CONFIG.naming.outputPattern`
- `CONFIG.naming.detailPattern`

### Colors look different

This may be related to profile conversion. Review:

```javascript
convertToSRGB: true
```

If needed, test the workflow with profile conversion disabled.

---

## Recommended production workflow

For larger product libraries, the safest workflow is:

1. Normalize source filenames first
2. Test the script on a small sample set
3. Confirm export dimensions and crop logic
4. Run the full batch
5. Review `batch_log.txt`
6. Archive both source and output folders

---

## Repository structure suggestion

```text
photoshop-batch-resize-rename-details/
├── README.md
├── LICENSE
├── batch_resize_rename_details.jsx
├── docs/
│   ├── getting-started-en.md
│   └── getting-started-da.md
└── examples/
    ├── input/
    └── output/
```

---

## Suggested license

Choose the license that fits your intended use.

Common options:

- MIT License
- Apache-2.0
- Proprietary internal-use license

If this script is for internal production use only, add a clear ownership and usage statement.

---

## Adobe references

Adobe documents that Photoshop scripts can be run through **File > Scripts > Browse**, that event-triggered automation is available through **Script Events Manager**, that UXP is the newer scripting model, and that legacy extensibility remains supported. Adobe also documents that the UXP DOM is not yet fully complete in all areas, with `batchPlay` available as a workaround in some cases.  

References:  
- Photoshop scripting help: https://helpx.adobe.com/photoshop/using/scripting.html  
- UXP scripting overview: https://developer.adobe.com/photoshop/uxp/2022/scripting/  
- Legacy extensibility: https://developer.adobe.com/photoshop/uxp/2022/guides/legacy-extensibility/  
- UXP for ExtendScript developers: https://developer.adobe.com/photoshop/uxp/2022/guides/uxp_for_you/uxp_for_extendscript_devs/
