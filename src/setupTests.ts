import '@testing-library/jest-dom';

window.HTMLElement.prototype.scrollIntoView = function() {};

global.fetch = () => Promise.resolve({
  json: () => Promise.resolve({})
}) as Promise<Response>;