#target photoshop
app.displayDialogs = DialogModes.NO;

// ======================================================
// BATCH RESIZE + RENAME + DETAIL CROPS
// Adobe Photoshop ExtendScript / JSX
// ======================================================

// -------------------------------
// CONFIG
// -------------------------------
var CONFIG = {
    // OUTPUT
    outputFormat: "jpg", // "jpg" or "png"
    jpgQuality: 10,      // 0-12
    pngCompression: 6,   // 0-9

    // COLOR PROFILE / BIT DEPTH
    convertToSRGB: true,
    flattenBeforeSave: true,

    // INPUT FILE TYPES
    allowedExtensions: ["jpg", "jpeg", "png", "tif", "tiff", "psd"],

    // NAMING
    naming: {
        separator: "_",
        lowercase: true,
        removeSpaces: true,
        outputPattern: "{product}_{color}_{view}_{formatName}",
        detailPattern: "{product}_{color}_{view}_detail{detailNo}_{formatName}"
    },

    // VIEW NAMES that count as environment shots
    environmentViews: ["miljo", "environment", "lifestyle", "scene"],

    // TARGET EXPORT FORMATS
    // mode:
    //  - "fit"      = fit inside box, no crop
    //  - "fillCrop" = fill box, then crop
    //  - "stretch"  = force exact size
    formats: [
        { name: "web", width: 2000, height: 2500, mode: "fillCrop" },
        { name: "square", width: 2000, height: 2000, mode: "fillCrop" },
        { name: "thumb", width: 1080, height: 1350, mode: "fillCrop" }
    ],

    // DETAIL CROPS
    // relative crop boxes in percentages of original image
    // x, y, w, h in 0..1
    makeDetailsFromEnvironment: true,
    detailCrops: [
        { name: "detail1", x: 0.12, y: 0.18, w: 0.32, h: 0.32 },
        { name: "detail2", x: 0.48, y: 0.22, w: 0.28, h: 0.28 },
        { name: "detail3", x: 0.30, y: 0.50, w: 0.30, h: 0.30 }
    ],

    // FOLDER STRUCTURE
    // true  => output/formatName/file.jpg
    // false => all files in one output folder
    createFormatSubfolders: true,

    // OVERWRITE
    overwriteExisting: true
};

// -------------------------------
// ENTRY
// -------------------------------
main();

function main() {
    var inputFolder = Folder.selectDialog("Vælg input-mappen med billeder");
    if (!inputFolder) {
        alert("Ingen input-mappe valgt.");
        return;
    }

    var outputFolder = Folder.selectDialog("Vælg output-mappen");
    if (!outputFolder) {
        alert("Ingen output-mappe valgt.");
        return;
    }

    var files = getAllFilesRecursive(inputFolder, CONFIG.allowedExtensions);
    if (files.length === 0) {
        alert("Ingen gyldige billedfiler fundet.");
        return;
    }

    var processed = 0;
    var failed = 0;
    var logLines = [];

    for (var i = 0; i < files.length; i++) {
        try {
            processOneFile(files[i], outputFolder, logLines);
            processed++;
        } catch (e) {
            failed++;
            logLines.push("ERROR: " + files[i].fsName + " :: " + e.toString());
        }
    }

    writeLog(outputFolder, logLines);

    alert(
        "Batch færdig.\n\n" +
        "Behandlet: " + processed + "\n" +
        "Fejl: " + failed
    );
}

// -------------------------------
// PROCESS SINGLE FILE
// -------------------------------
function processOneFile(file, outputRoot, logLines) {
    var meta = parseFilename(file.name);

    if (!meta.product || !meta.color || !meta.view) {
        logLines.push("SKIPPED (kunne ikke parse filnavn): " + file.name);
        return;
    }

    var originalDoc = app.open(file);

    try {
        ensureRgb8(originalDoc);

        if (CONFIG.convertToSRGB) {
            safeConvertToSRGB(originalDoc);
        }

        // Standard format exports
        for (var f = 0; f < CONFIG.formats.length; f++) {
            var formatDef = CONFIG.formats[f];
            var exportDoc = originalDoc.duplicate();

            try {
                resizeDocumentToFormat(exportDoc, formatDef);

                if (CONFIG.flattenBeforeSave && exportDoc.layers.length > 1) {
                    exportDoc.flatten();
                }

                var baseName = buildBaseName(meta, formatDef.name, false, null);
                var outFolder = ensureOutputFolder(outputRoot, formatDef.name);
                var outFile = new File(outFolder.fsName + "/" + baseName + "." + CONFIG.outputFormat);

                saveDocument(exportDoc, outFile);
                logLines.push("OK: " + outFile.fsName);

            } finally {
                exportDoc.close(SaveOptions.DONOTSAVECHANGES);
            }
        }

        // Detail crops from environment images
        if (CONFIG.makeDetailsFromEnvironment && isEnvironmentView(meta.view)) {
            for (var d = 0; d < CONFIG.detailCrops.length; d++) {
                var cropDef = CONFIG.detailCrops[d];

                for (var ff = 0; ff < CONFIG.formats.length; ff++) {
                    var detailFormat = CONFIG.formats[ff];
                    var detailDoc = originalDoc.duplicate();

                    try {
                        applyRelativeCrop(detailDoc, cropDef);
                        resizeDocumentToFormat(detailDoc, detailFormat);

                        if (CONFIG.flattenBeforeSave && detailDoc.layers.length > 1) {
                            detailDoc.flatten();
                        }

                        var detailName = buildBaseName(meta, detailFormat.name, true, d + 1);
                        var detailFolder = ensureOutputFolder(outputRoot, detailFormat.name);
                        var detailFile = new File(detailFolder.fsName + "/" + detailName + "." + CONFIG.outputFormat);

                        saveDocument(detailDoc, detailFile);
                        logLines.push("OK DETAIL: " + detailFile.fsName);

                    } finally {
                        detailDoc.close(SaveOptions.DONOTSAVECHANGES);
                    }
                }
            }
        }

    } finally {
        originalDoc.close(SaveOptions.DONOTSAVECHANGES);
    }
}

// -------------------------------
// FILENAME PARSING
// -------------------------------
// Expected examples:
// product_color_view.jpg
// brand_product_color_view.jpg
// If more than 3 parts exist, last 2 are color + view, the rest becomes product.
function parseFilename(filename) {
    var base = stripExtension(filename);
    base = normalizeToken(base);

    var parts = base.split("_");
    if (parts.length < 3) {
        return { product: null, color: null, view: null };
    }

    var view = parts[parts.length - 1];
    var color = parts[parts.length - 2];
    var productParts = parts.slice(0, parts.length - 2);
    var product = productParts.join("_");

    return {
        product: product,
        color: color,
        view: view
    };
}

// -------------------------------
// NAME BUILDER
// -------------------------------
function buildBaseName(meta, formatName, isDetail, detailNo) {
    var pattern = isDetail ? CONFIG.naming.detailPattern : CONFIG.naming.outputPattern;

    var result = pattern
        .replace("{product}", meta.product)
        .replace("{color}", meta.color)
        .replace("{view}", meta.view)
        .replace("{formatName}", formatName)
        .replace("{detailNo}", pad2(detailNo || 0));

    result = normalizeToken(result);
    return result;
}

// -------------------------------
// RESIZE LOGIC
// -------------------------------
function resizeDocumentToFormat(doc, formatDef) {
    var targetW = UnitValue(formatDef.width, "px");
    var targetH = UnitValue(formatDef.height, "px");

    if (formatDef.mode === "stretch") {
        doc.resizeImage(targetW, targetH, null, ResampleMethod.BICUBICSHARPER);
        return;
    }

    var currentW = doc.width.as("px");
    var currentH = doc.height.as("px");
    var targetRatio = formatDef.width / formatDef.height;
    var currentRatio = currentW / currentH;

    if (formatDef.mode === "fit") {
        var fitScale = Math.min(formatDef.width / currentW, formatDef.height / currentH);
        doc.resizeImage(
            UnitValue(Math.round(currentW * fitScale), "px"),
            UnitValue(Math.round(currentH * fitScale), "px"),
            null,
            ResampleMethod.BICUBICSHARPER
        );
        return;
    }

    if (formatDef.mode === "fillCrop") {
        var fillScale = Math.max(formatDef.width / currentW, formatDef.height / currentH);
        doc.resizeImage(
            UnitValue(Math.round(currentW * fillScale), "px"),
            UnitValue(Math.round(currentH * fillScale), "px"),
            null,
            ResampleMethod.BICUBICSHARPER
        );

        centerCropToSize(doc, formatDef.width, formatDef.height);
        return;
    }

    throw new Error("Ukendt resize mode: " + formatDef.mode);
}

// -------------------------------
// DETAIL CROPPING
// -------------------------------
function applyRelativeCrop(doc, cropDef) {
    var w = doc.width.as("px");
    var h = doc.height.as("px");

    var left = Math.round(w * cropDef.x);
    var top = Math.round(h * cropDef.y);
    var right = Math.round(left + (w * cropDef.w));
    var bottom = Math.round(top + (h * cropDef.h));

    // safety clamp
    left = clamp(left, 0, w - 2);
    top = clamp(top, 0, h - 2);
    right = clamp(right, left + 1, w);
    bottom = clamp(bottom, top + 1, h);

    doc.crop([
        UnitValue(left, "px"),
        UnitValue(top, "px"),
        UnitValue(right, "px"),
        UnitValue(bottom, "px")
    ]);
}

function centerCropToSize(doc, targetW, targetH) {
    var w = doc.width.as("px");
    var h = doc.height.as("px");

    var left = Math.round((w - targetW) / 2);
    var top = Math.round((h - targetH) / 2);
    var right = left + targetW;
    var bottom = top + targetH;

    doc.crop([
        UnitValue(left, "px"),
        UnitValue(top, "px"),
        UnitValue(right, "px"),
        UnitValue(bottom, "px")
    ]);
}

// -------------------------------
// SAVE
// -------------------------------
function saveDocument(doc, fileObj) {
    if (fileObj.exists && !CONFIG.overwriteExisting) {
        throw new Error("Fil findes allerede: " + fileObj.fsName);
    }

    if (CONFIG.outputFormat === "jpg") {
        saveAsJPG(doc, fileObj, CONFIG.jpgQuality);
    } else if (CONFIG.outputFormat === "png") {
        saveAsPNG(doc, fileObj);
    } else {
        throw new Error("Ukendt outputformat: " + CONFIG.outputFormat);
    }
}

function saveAsJPG(doc, fileObj, quality) {
    var opts = new JPEGSaveOptions();
    opts.quality = quality;
    opts.embedColorProfile = true;
    opts.matte = MatteType.NONE;
    opts.formatOptions = FormatOptions.STANDARDBASELINE;
    doc.saveAs(fileObj, opts, true, Extension.LOWERCASE);
}

function saveAsPNG(doc, fileObj) {
    var opts = new PNGSaveOptions();
    doc.saveAs(fileObj, opts, true, Extension.LOWERCASE);
}

// -------------------------------
// COLOR / MODE HELPERS
// -------------------------------
function ensureRgb8(doc) {
    if (doc.mode !== DocumentMode.RGB) {
        doc.changeMode(ChangeMode.RGB);
    }
    try {
        if (doc.bitsPerChannel !== BitsPerChannelType.EIGHT) {
            doc.bitsPerChannel = BitsPerChannelType.EIGHT;
        }
    } catch (e) {
        // ignore if unsupported in current file context
    }
}

function safeConvertToSRGB(doc) {
    try {
        doc.convertProfile("sRGB IEC61966-2.1", Intent.PERCEPTUAL, true, true);
    } catch (e) {
        // If profile conversion fails, continue without hard stop
    }
}

// -------------------------------
// FILE SYSTEM
// -------------------------------
function ensureOutputFolder(root, formatName) {
    var folder = root;
    if (CONFIG.createFormatSubfolders) {
        folder = new Folder(root.fsName + "/" + formatName);
        if (!folder.exists) folder.create();
    }
    return folder;
}

function getAllFilesRecursive(folder, allowedExts) {
    var out = [];
    var entries = folder.getFiles();

    for (var i = 0; i < entries.length; i++) {
        var item = entries[i];

        if (item instanceof Folder) {
            out = out.concat(getAllFilesRecursive(item, allowedExts));
        } else if (item instanceof File) {
            var ext = getExtension(item.name);
            if (containsIgnoreCase(allowedExts, ext)) {
                out.push(item);
            }
        }
    }
    return out;
}

function writeLog(outputFolder, lines) {
    try {
        var logFile = new File(outputFolder.fsName + "/batch_log.txt");
        logFile.encoding = "UTF8";
        logFile.open("w");
        for (var i = 0; i < lines.length; i++) {
            logFile.writeln(lines[i]);
        }
        logFile.close();
    } catch (e) {}
}

// -------------------------------
// UTILS
// -------------------------------
function isEnvironmentView(viewName) {
    var v = normalizeToken(viewName);
    for (var i = 0; i < CONFIG.environmentViews.length; i++) {
        if (v === normalizeToken(CONFIG.environmentViews[i])) return true;
    }
    return false;
}

function normalizeToken(str) {
    var s = str;
    s = stripExtension(s);
    if (CONFIG.naming.removeSpaces) s = s.replace(/\s+/g, "_");
    s = s.replace(/-+/g, "_");
    s = s.replace(/__+/g, "_");
    s = s.replace(/[^\wæøåÆØÅ]+/g, "_");
    s = s.replace(/^_+|_+$/g, "");
    if (CONFIG.naming.lowercase) s = s.toLowerCase();
    return s;
}

function stripExtension(name) {
    return name.replace(/\.[^\.]+$/, "");
}

function getExtension(name) {
    var m = name.match(/\.([^\.]+)$/);
    return m ? m[1].toLowerCase() : "";
}

function containsIgnoreCase(arr, val) {
    val = (val || "").toLowerCase();
    for (var i = 0; i < arr.length; i++) {
        if ((arr[i] + "").toLowerCase() === val) return true;
    }
    return false;
}

function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
}

function pad2(n) {
    n = parseInt(n, 10);
    if (n < 10) return "0" + n;
    return "" + n;
}
