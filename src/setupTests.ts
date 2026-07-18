import '@testing-library/jest-dom';

window.HTMLElement.prototype.scrollIntoView = function() {};

(window as any).IS_TEST_ENV = true;

// Mock EventSource for server-sent events in JSDOM
class EventSourceMock {
  close() {}
  onmessage() {}
}
(window as any).EventSource = (window as any).EventSource || EventSourceMock;

// Mock ResizeObserver for Recharts / responsiveness
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}
window.ResizeObserver = window.ResizeObserver || ResizeObserverMock;

// Mock Canvas context for WebcamCrowdDetection and canvas tests
HTMLCanvasElement.prototype.getContext = function (type: string) {
  if (type === '2d') {
    return {
      fillRect: () => {},
      clearRect: () => {},
      getImageData: (x: number, y: number, w: number, h: number) => ({
        data: new Uint8ClampedArray(w * h * 4)
      }),
      putImageData: () => {},
      createImageData: () => [],
      drawImage: () => {},
      beginPath: () => {},
      arc: () => {},
      fill: () => {},
      stroke: () => {},
    } as any;
  }
  return null;
};

global.fetch = () => Promise.resolve({
  json: () => Promise.resolve({})
}) as Promise<Response>;