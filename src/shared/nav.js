// 自定义导航栏尺寸：状态栏高度 + 导航内容区高度（与微信胶囊按钮对齐）
export function getNav() {
  let statusBar = 20
  let navBar = 44
  let menuRight = 0
  try {
    const sys = uni.getSystemInfoSync()
    statusBar = sys.statusBarHeight || 20
  } catch (e) {}
  // #ifdef H5
  // 浏览器无状态栏，占位高度置 0，避免顶部多出一块空白
  statusBar = 0
  // #endif
  return { statusBar, navBar, total: statusBar + navBar, menuRight }
}
