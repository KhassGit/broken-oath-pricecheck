# Contributing to Oath Pricecheck

Bug reports, translations, documentation and code contributions are welcome. [Open an issue](https://github.com/KhassGit/broken-oath-pricecheck/issues) for a bug or suggestion. For code changes, fork the repository, create a branch, test the change and [open a pull request](https://github.com/KhassGit/broken-oath-pricecheck/pulls). For a UI change, include a screenshot in English and describe how you tested it.

## Build from source

Windows x64, PowerShell, Node.js 22.12+ and Python 3.14 x64:

```powershell
python -m venv build-env
.\build-env\Scripts\python.exe -m pip install -r scanner/requirements-build.txt
.\scripts\build.ps1 -Python (Resolve-Path .\build-env\Scripts\python.exe)
```

Builds produce a Windows installer and portable ZIP under `release`. The build script verifies the Electron download checksum and accepts an existing archive via `-ElectronZip`.

## Player documentation

Document new controls, examples and English screenshots in the corresponding player guide under `docs/`. Keep the main README focused on installation, quick start and guide navigation.
