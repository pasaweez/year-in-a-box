"""Writes the unsigned shortcut. The page sends the image link and the shortcut saves it in a file.
With no input, such as a tap on the shortcut or an automation, it uses the saved link. Then it sets the card on the Lock Screen, and a soft picture in the same colors on the Home Screen.
Run: python3 scripts/make_shortcut.py out.shortcut, then: shortcuts sign --mode anyone -i out.shortcut -o data/year-in-a-box.shortcut"""
import plistlib, sys, uuid
IF, LINK, TEXT, IMAGE, SOFT = (str(uuid.uuid4()).upper() for _ in range(5))
FILE = "year-in-a-box-link.txt"  # in the Shortcuts folder of iCloud Drive. One phone, one card: the last card wins.
att = lambda v: {"Value": v, "WFSerializationType": "WFTextTokenAttachment"}
out = lambda u, name: {"OutputUUID": u, "Type": "ActionOutput", "OutputName": name}
INPUT = {"Type": "ExtensionInput"}
def picture(uid, end=""):  # downloads the saved link, with an extra part at its end
    return ("is.workflow.actions.downloadurl", {"WFHTTPMethod": "GET", "UUID": uid, "WFURL": {
        "Value": {"string": "\ufffc" + end, "attachmentsByRange": {"{0, 1}": out(TEXT, "Text")}}, "WFSerializationType": "WFTextTokenString"}})
def wallpaper(uid, screen):
    # Unset values default to on, and then iOS zooms the picture or asks each time.
    return ("is.workflow.actions.wallpaper.set", {"WFInput": att(out(uid, "Contents of URL")), "WFWallpaperLocation": [screen],
        "WFWallpaperSmartCrop": False, "WFWallpaperShowPreview": False, "WFWallpaperLegibilityBlur": False})
actions = [
    ("is.workflow.actions.conditional", {"GroupingIdentifier": IF, "WFControlFlowMode": 0, "WFCondition": 100,  # 100: has any value
        "WFInput": {"Type": "Variable", "Variable": att(INPUT)}}),
    ("is.workflow.actions.documentpicker.save", {"WFInput": att(INPUT), "WFAskWhereToSave": False,
        "WFSaveFileOverwrite": True, "WFFileDestinationPath": FILE}),
    ("is.workflow.actions.conditional", {"GroupingIdentifier": IF, "WFControlFlowMode": 2}),
    ("is.workflow.actions.documentpicker.open", {"UUID": LINK, "WFGetFilePath": FILE, "WFShowFilePicker": False, "WFFileErrorIfNotFound": True}),
    ("is.workflow.actions.detect.text", {"UUID": TEXT, "WFInput": att(out(LINK, "File"))}),
    picture(IMAGE), picture(SOFT, "&home=1"),
    # The Home Screen comes last. If the first action also changes the Home Screen, the second one puts the soft picture there.
    wallpaper(IMAGE, "Lock Screen"), wallpaper(SOFT, "Home Screen"),
]
# A shared shortcut cannot carry the choice of a wallpaper, so the iPhone asks for it when the user adds the shortcut.
ASK = [{"ActionIndex": n, "Category": "Parameter", "ParameterKey": "WFSelectedPoster", "Text": f"Choose the wallpaper for your goals ({p['WFWallpaperLocation'][0]}). Choose the same one both times."}
    for n, (i, p) in enumerate(actions) if i.endswith("wallpaper.set")]
plistlib.dump({
    "WFWorkflowActions": [{"WFWorkflowActionIdentifier": i, "WFWorkflowActionParameters": p} for i, p in actions],
    "WFWorkflowClientVersion": "3514.0.4.200", "WFWorkflowMinimumClientVersion": 900, "WFWorkflowMinimumClientVersionString": "900",
    "WFWorkflowIcon": {"WFWorkflowIconGlyphNumber": 59511, "WFWorkflowIconStartColor": 4282601983},
    "WFWorkflowHasShortcutInputVariables": True,
    "WFWorkflowNoInputBehavior": {"Name": "WFWorkflowNoInputBehaviorContinue", "Parameters": {}}, "WFWorkflowImportQuestions": ASK, "WFWorkflowTypes": [],
    "WFWorkflowInputContentItemClasses": ["WFStringContentItem", "WFURLContentItem"], "WFWorkflowOutputContentItemClasses": [],
}, open(sys.argv[1], "wb"), fmt=plistlib.FMT_BINARY)
