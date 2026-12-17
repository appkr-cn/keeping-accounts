// 自定义导航栏尺寸：状态栏高度 + 导航内容区高度（微信对齐胶囊，其他小程序回退默认高度）
export function getNav() {
  let statusBar = 20
  let navBar = 44
  let menuRight = 0
  try {
    const sys = uni.getSystemInfoSync()
    statusBar = sys.statusBarHeight || 20
    // #ifdef MP
    const menu = typeof uni.getMenuButtonBoundingClientRect === 'function'
      ? uni.getMenuButtonBoundingClientRect()
      : null
    if (menu && menu.height) {
      // 导航内容高度 = 胶囊高度 + 胶囊上下间距 ×2
      navBar = (menu.top - statusBar) * 2 + menu.height
      // 右侧需为胶囊预留的空间（屏幕宽 - 胶囊左缘 + 与胶囊的间距）
      menuRight = sys.windowWidth - menu.left + 20
    }
    // #endif
  } catch (e) {}
  // #ifdef H5
  // 浏览器无状态栏，占位高度置 0，避免顶部多出一块空白
  statusBar = 0
  // #endif
  return { statusBar, navBar, total: statusBar + navBar, menuRight }
}
