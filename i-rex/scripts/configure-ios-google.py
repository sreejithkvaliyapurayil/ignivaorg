"""Add the downloaded Firebase plist and OAuth callback to the local Xcode project."""
from pathlib import Path
import plistlib

root = Path(__file__).resolve().parents[1] / "ios" / "App"
firebase = root / "App" / "GoogleService-Info.plist"
if not firebase.exists():
    raise SystemExit(0)

config = plistlib.loads(firebase.read_bytes())
scheme = config.get("REVERSED_CLIENT_ID")
if not scheme or not config.get("CLIENT_ID") or config.get("BUNDLE_ID") != "com.ignivagroup.irex":
    raise SystemExit("Download the Google-enabled Firebase plist for com.ignivagroup.irex.")
info_path = root / "App" / "Info.plist"
info = plistlib.loads(info_path.read_bytes())
types = info.get("CFBundleURLTypes", [])
types = [item for item in types if item.get("CFBundleURLName") != "I-REX Google OAuth"]
types.append({"CFBundleURLName": "I-REX Google OAuth", "CFBundleURLSchemes": [scheme]})
info["CFBundleURLTypes"] = types
info_path.write_bytes(plistlib.dumps(info, sort_keys=False))

project = root / "App.xcodeproj" / "project.pbxproj"
source = project.read_text()
if "GoogleService-Info.plist in Resources" not in source:
    build = "218DCC92446802881201FA10"
    ref = "218DCC92446802881201FA11"
    modifications = {
        "/* Begin PBXBuildFile section */": f"\n\t\t{build} /* GoogleService-Info.plist in Resources */ = {{isa = PBXBuildFile; fileRef = {ref}; }};",
        "/* Begin PBXFileReference section */": f"\n\t\t{ref} /* GoogleService-Info.plist */ = {{isa = PBXFileReference; lastKnownFileType = text.plist.xml; path = \"GoogleService-Info.plist\"; sourceTree = \"<group>\"; }};",
        "\t\t\t\t504EC3131FED79650016851F /* Info.plist */,": f"\n\t\t\t\t{ref} /* GoogleService-Info.plist */,",
        "\t\t\t\t50B271D11FEDC1A000F3C39B /* public in Resources */,": f"\n\t\t\t\t{build} /* GoogleService-Info.plist in Resources */,",
    }
    for anchor, addition in modifications.items():
        if source.count(anchor) != 1:
            raise SystemExit("Unable to locate Firebase resource insertion in Xcode project.")
        source = source.replace(anchor, anchor + addition, 1)
    project.write_text(source)
