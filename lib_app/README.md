# lib_app

A library management desktop app with a React/Electron interface and a C++ MySQL backend.

Start with [the C++ code guide](backend/README.md) and [database setup](DATABASE.md).

## Recommended IDE Setup

- [VSCode](https://code.visualstudio.com/) + [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint) + [Prettier](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode)

## Project Setup

### Install

```bash
$ npm install
```

### Development

On this Windows laptop, `npm.cmd run dev` builds the C++ backend and starts Electron. The build uses MSYS2 g++ and the installed MySQL client headers/libraries; see the backend guide for paths and setup on another computer.

```bash
$ npm run dev
```

### Build

```bash
# For windows
$ npm run build:win

```

The native backend build currently targets Windows. macOS/Linux packaging requires a platform-specific backend build first.
