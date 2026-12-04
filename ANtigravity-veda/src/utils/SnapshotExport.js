/**
 * SnapshotExport
 * Captures high-resolution PNG snapshot from the WebGL canvas
 * and triggers immediate local download for study notes and medical review.
 */
export class SnapshotExport {
  constructor(renderer, scene, camera) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
  }

  takeSnapshot(filenamePrefix = 'antigravity_veda_anatomy') {
    // Force a fresh render to ensure back-buffer contains current frame
    this.renderer.render(this.scene, this.camera);

    const canvas = this.renderer.domElement;
    const dataUrl = canvas.toDataURL('image/png');

    const now = new Date();
    const timestamp = now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const filename = `${filenamePrefix}_${timestamp}.png`;

    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Trigger visual notification
    this._showFlashNotification();
  }

  _showFlashNotification() {
    const toast = document.createElement('div');
    toast.className = 'snapshot-toast';
    toast.innerHTML = `<span>📸</span> <span>High-Res Snapshot Exported & Downloaded</span>`;
    document.body.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('fade-out');
      setTimeout(() => {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 400);
    }, 2200);
  }
}
