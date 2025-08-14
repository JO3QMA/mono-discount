(() => {
	const INPUT_ID = 'campaignCode';
	const INPUT_RATE_ID = 'discountRate';
	const SAVE_ID = 'saveBtn';
	const STATUS_ID = 'status';
	const STORAGE_KEY = 'campaign_code_value';
	const STORAGE_KEY_DISCOUNT = 'discount_rate_percent';

	const $ = (id) => document.getElementById(id);

	const load = async () => {
		try {
			const data = await chrome.storage.sync.get({ [STORAGE_KEY]: '', [STORAGE_KEY_DISCOUNT]: 15 });
			$(INPUT_ID).value = data[STORAGE_KEY] || '';
			$(INPUT_RATE_ID).value = data[STORAGE_KEY_DISCOUNT] ?? 15;
		} catch (e) {
			console.error('Failed to load from storage', e);
		}
	};

	const save = async () => {
		const value = $(INPUT_ID).value.trim();
		const rateRaw = $(INPUT_RATE_ID).value.trim();
		let rateNum = Number(rateRaw);
		if (!Number.isFinite(rateNum)) rateNum = 15;
		rateNum = Math.max(0, Math.min(100, Math.round(rateNum)));
		try {
			await chrome.storage.sync.set({ [STORAGE_KEY]: value, [STORAGE_KEY_DISCOUNT]: rateNum });
			const s = $(STATUS_ID);
			s.textContent = '保存しました。';
			setTimeout(() => (s.textContent = ''), 2000);
		} catch (e) {
			console.error('Failed to save to storage', e);
		}
	};

	document.addEventListener('DOMContentLoaded', () => {
		$(SAVE_ID).addEventListener('click', save);
		load();
	});
})();
