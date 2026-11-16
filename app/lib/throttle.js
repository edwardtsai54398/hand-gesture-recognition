// 節流：wait 毫秒內最多執行一次 fn
// 間隔內的呼叫不會直接丟掉，會在間隔結束時用「最後一次」的參數補執行，確保畫面停在最新的值
export function throttle(fn, wait) {
  let last = 0; // 上次執行的時間
  let timer = null;

  return (...args) => {
    const remaining = wait - (Date.now() - last);
    clearTimeout(timer); // 取消前一個補執行，只保留最新的參數

    if (remaining <= 0) {
      // 距離上次已超過 wait，立刻執行
      last = Date.now();
      fn(...args);
    } else {
      // 還在間隔內，等間隔結束再執行
      timer = setTimeout(() => {
        last = Date.now();
        fn(...args);
      }, remaining);
    }
  };
}
