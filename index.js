/**
 * hanako-openbiliclaw 生命周期入口（full-access）
 *
 * Hana 生命周期约定：default export class，onload() 为启动钩子，
 * ctx 通过 this.ctx 访问，清理函数通过 this.register(fn) 注册。
 */
import { startListener, stopListener } from './lib/listener.js';

export default class HanakoOpenBiliClawPlugin {
  async onload() {
    const ctx = this.ctx;
    ctx.log.info('openbili onload: starting push listener');
    startListener(ctx).catch((err) => ctx.log.error('openbili listener start failed', String(err)));
    this.register(() => {
      stopListener(ctx).catch(() => {});
    });
  }
}
