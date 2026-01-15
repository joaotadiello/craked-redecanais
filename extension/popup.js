document.addEventListener('DOMContentLoaded', async () => {
	const toggleSwitch = document.getElementById('toggleSwitch');
	const toggleStatus = document.getElementById('toggleStatus');

	const { isEnabled } = await chrome.storage.local.get('isEnabled');
	toggleSwitch.checked = isEnabled || false;
	updateToggleUI(isEnabled || false);

	toggleSwitch.addEventListener('change', async () => {
		const enabled = toggleSwitch.checked;
		await chrome.storage.local.set({ isEnabled: enabled });
		updateToggleUI(enabled);
	});

	function updateToggleUI(enabled) {
		toggleStatus.textContent = enabled ? 'ON' : 'OFF';
		toggleStatus.classList.toggle('active', enabled);
	}
});