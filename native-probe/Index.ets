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

  aboutToAppear(): void { this.leaving = false; }
  aboutToDisappear(): void {
    this.leaving = true;
    if (!this.busy) this.stop();
  }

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
      if (this.leaving) return;
      this.controller = c;
      phase = '监听';
      c.on('click', () => {
        if (this.controller === c) this.count++;
      });
      c.on('stateChange', (state: floatingBall.FloatingBallState) => {
        if (this.controller !== c) return;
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
        this.status = '启动成功，请切到其他应用点球，再返回查看次数';
      }
    } catch (error) {
      if (this.controller) this.release(this.controller);
      this.status = phase + '失败，错误码 ' + (error as BusinessError).code;
    } finally {
      this.busy = false;
      if (this.leaving && this.running) await this.stop();
    }
  }

  async stop(): Promise<void> {
    const c = this.controller;
    if (this.busy || !c) return;
    this.busy = true;
    try {
      await c.stopFloatingBall();
      this.release(c);
      this.status = '已停止';
    } catch (error) {
      if (this.controller === c) this.status = '停止失败，可重试。错误码 ' + (error as BusinessError).code;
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
