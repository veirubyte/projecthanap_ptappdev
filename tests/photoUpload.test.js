const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../public/js/photoUploadHelper.js'), 'utf8');

function browser(response) {
  const window = { location: { assign: vi.fn() } };
  const fetch = vi.fn().mockResolvedValue(response);
  vm.runInNewContext(source, { window, URL, fetch, FormData: class {} });
  const error = { classList: { toggle: vi.fn() }, focus: vi.fn() };
  const submit = () => window.hanapPhotoHelper.submitWithPhotos({ action: '/items/report' }, error);
  return { submit, error, fetch, navigate: window.location.assign };
}

it('TC-090 retains the form after a proxy 413 and only posts again on explicit retry', async () => {
  const page = browser({ status: 413 });
  expect(await page.submit()).toBe(false);
  expect(page.fetch).toHaveBeenCalledTimes(1);
  expect(page.error.textContent).toContain('select smaller images');
  expect(page.error.focus).toHaveBeenCalledOnce();
  expect(page.navigate).not.toHaveBeenCalled();
  page.fetch.mockResolvedValueOnce({ redirected: true, url: 'https://example.test/dashboard' });
  expect(await page.submit()).toBe(true);
  expect(page.navigate).toHaveBeenCalledWith('https://example.test/dashboard');
});

it('TC-031 displays a redirected upload error without discarding the form', async () => {
  const page = browser({ redirected: true, url: 'https://example.test/items/new?error=Invalid+photo' });
  expect(await page.submit()).toBe(false);
  expect(page.error.textContent).toBe('Invalid photo');
  expect(page.navigate).not.toHaveBeenCalled();
});
