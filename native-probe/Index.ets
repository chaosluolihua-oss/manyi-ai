import { floatingBall } from '@kit.ArkUI';
import { BusinessError } from '@kit.BasicServicesKit';

@Entry
@Component
struct Index {
  @State status: string = '待验证 · 仅测试点击，不截屏';
  @State count: number = 0;
  @State busy: boolean = false;
  @State running: boolean = false;
  private controller?: floatingBall.FloatingBallController;
  private leaving: boolean = false;
  // 每轮启动分配编号。即使系统复用同一控制器，过期的点击与停止通知也不能影响新一轮。
  private session: number = 0;
  // 组件销毁会取消尚未完成的启动；重新进入页面也不能撤销该取消请求。
  private cancelStart: boolean = false;

  aboutToAppear(): void { this.leaving = false; }
  aboutToDisappear(): void {
    this.leaving = true;
    this.cancelStart = true;
    if (!this.busy) this.stop();
  }

  // 先断开页面对控制器的引用，再移除监听，避免清理期间的通知反复进入。
  private release(c: floatingBall.FloatingBallController): void {
    if (this.controller !== c) return;
    this.controller = undefined;
    this.running = false;
    try { c.off('click'); } catch {}
    try { c.off('stateChange'); } catch {}
  }

  async start(): Promise<void> {
    if (this.busy || this.controller || this.leaving) return;
    this.busy = true;
    this.cancelStart = false;
    this.session += 1;
    const session = this.session;
    const previousCount = this.count;
    let phase: string = '能力检查';
    try {
      if (!canIUse('SystemCapability.Window.SessionManager') || !floatingBall.isFloatingBallEnabled()) {
        this.status = '当前环境未启用闪控球';
        return;
      }
      const context = this.getUIContext().getHostContext();
      if (!context) { this.status = '缺少前台上下文'; return; }
      phase = '创建';
      const c = await floatingBall.create({ context: context });
      if (this.cancelStart || this.leaving) {
        this.status = '已取消启动';
        return;
      }
      this.controller = c;
      phase = '监听';
      c.on('click', () => {
        if (this.session === session && this.controller === c && !this.cancelStart && !this.leaving) this.count++;
      });
      c.on('stateChange', (state: floatingBall.FloatingBallState) => {
        if (this.session !== session || this.controller !== c) return;
        if (state === floatingBall.FloatingBallState.STOPPED) {
          this.release(c);
          this.status = '系统已停止闪控球';
        }
      });
      phase = '启动';
      this.count = 0;
      await c.startFloatingBall({ template: floatingBall.FloatingBallTemplate.SIMPLE, title: '漫译' });
      if (this.controller === c) {
        this.running = true;
        if (!this.cancelStart) this.status = '启动成功，请切到其他应用点球，再返回查看次数';
      }
    } catch (error) {
      // 新球没有启动时保留前一次验收的计数。系统已停止时，不用稍晚的异常覆盖提示。
      if (phase === '启动') {
        this.count = previousCount;
        if (!this.controller) return;
      }
      if (this.controller) this.release(this.controller);
      this.status = phase + '失败' + (error ? '，错误码 ' + (error as BusinessError).code : '，请重试');
    } finally {
      this.busy = false;
      // 启动接口已经发出时无法马上中止，等它结束再停止，避免遗漏残留闪控球。
      if ((this.cancelStart || this.leaving) && this.running) await this.stop();
    }
  }

  async stop(): Promise<void> {
    const c = this.controller;
    if (this.busy || !c) return;
    this.busy = true;
    try {
      await c.stopFloatingBall();
      // 系统可能先于异步返回通知停止。已处理的通知无需重复更新页面。
      if (this.controller !== c) return;
      this.release(c);
      this.status = '已停止';
    } catch (error) {
      if (this.controller === c) {
        // 停止失败时球仍可能存在，重新进入后允许继续计数和手动重试。
        this.cancelStart = false;
        this.status = '停止失败，可重试。' + (error ? '错误码 ' + (error as BusinessError).code : '');
      }
    } finally { this.busy = false; }
  }

  build() {
    Column({ space: 20 }) {
      Text('漫译 AI · 闪控球验证').fontSize(23)
      Text(this.status).fontSize(17)
      Text('点击次数 ' + this.count).fontSize(26)
      Button('启动闪控球').enabled(!this.running && !this.busy)
        .onClick(() => { this.start(); })
      Button('停止').enabled(this.running && !this.busy)
        .onClick(() => { this.stop(); })
    }.padding(24).width('100%')
  }
}
