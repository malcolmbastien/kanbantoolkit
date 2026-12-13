// The package ships typings for the module name `domino`, not for `@mixmark-io/domino` it is installed as.
declare module '@mixmark-io/domino' {
  const domino: {
    createWindow(html?: string, address?: string): Window
    createDocument(html?: string, force?: boolean): Document
  }
  export default domino
}
