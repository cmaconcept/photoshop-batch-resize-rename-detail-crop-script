# Getting Started

This guide explains how to run the Photoshop batch script for resizing, renaming, and creating detail crops.

## 1. What you need

Before you begin, make sure you have:

- Adobe Photoshop
- the script file: `batch_resize_rename_details.jsx`
- a folder containing your source images
- permission to write files to an output folder

Photoshop supports running scripts from **File > Scripts > Browse**. Adobe documents this as a standard way to execute scripts saved outside the application scripts folder.

## 2. Prepare your files

The script depends on filename structure.

Your source files should follow this naming rule:

`product_color_view.ext`

Examples:

- `nova_sofa_sand_front.jpg`
- `nova_sofa_sand_side.jpg`
- `nova_sofa_sand_miljo.jpg`

If the filename cannot be parsed into at least:

- product
- color
- view

then the file will be skipped.

## 3. Review the script configuration

Open `batch_resize_rename_details.jsx` in a text editor.

Review the `CONFIG` section at the top of the file.

Pay special attention to:

- `outputFormat`
- `jpgQuality`
- `formats`
- `environmentViews`
- `detailCrops`
- `overwriteExisting`

## 4. Launch Photoshop

Open Adobe Photoshop.

## 5. Run the script

Go to:

`File > Scripts > Browse...`

Then select:

`batch_resize_rename_details.jsx`

## 6. Select the input folder

When prompted, choose the folder containing your source images.

The script scans this folder recursively, including subfolders.

## 7. Select the output folder

When prompted, choose the destination folder for the exported files.

If `createFormatSubfolders` is enabled, the script creates one subfolder per output format.

## 8. Wait for processing to finish

The script opens each file, processes it, and exports the configured outputs.

For environment images, it also creates detail crops.

At the end, Photoshop displays a completion message.

## 9. Review the results

Open the output folder and verify:

- file names
- dimensions
- crop results
- `batch_log.txt`

## 10. Validate before full production

Before processing a full image library, always test with a small sample set.

Recommended test set:

- one standard product image
- one environment image
- one file with a different aspect ratio
- one PSD or TIFF if those are part of your workflow

## 11. Common checks

Check these points after your first test run:

- Are filenames correct?
- Are dimensions correct?
- Is the crop behavior correct?
- Are environment images producing detail crops?
- Are colors acceptable after profile conversion?
- Is any file skipped unexpectedly?

## 12. Safe production advice

For production use:

- keep a backup of your original files
- export into a clean empty folder
- disable overwrite if needed
- review the log after each run

## 13. If something goes wrong

Start by checking:

- the filename structure
- the `CONFIG` section
- the output folder permissions
- `batch_log.txt`

If detail crops are missing, verify that the view name is listed in:

```javascript
environmentViews
```

If output names are wrong, review:

```javascript
outputPattern
detailPattern
parseFilename()
```
