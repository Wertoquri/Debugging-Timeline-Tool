import * as vscode from 'vscode';

let isRecording = false;
let eventCount = 0;

export function activate(context: vscode.ExtensionContext) {
	console.log('Debug Timeline Tool is now active! 🎬');

	// Create status bar item
	const statusBarItem = vscode.window.createStatusBarItem(
		vscode.StatusBarAlignment.Right,
		100
	);
	statusBarItem.command = 'debugTimeline.open';
	statusBarItem.text = '$(record) Timeline';
	statusBarItem.tooltip = 'Debug Timeline Tool - Click to open';
	statusBarItem.show();

	// Register commands
	const startCommand = vscode.commands.registerCommand('debugTimeline.start', () => {
		isRecording = true;
		statusBarItem.text = '$(record) Recording';
		statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.errorBackground');
		vscode.window.showInformationMessage('🎬 Debug Timeline: Recording started');
	});

	const stopCommand = vscode.commands.registerCommand('debugTimeline.stop', () => {
		isRecording = false;
		statusBarItem.text = '$(stop) Stopped';
		statusBarItem.backgroundColor = undefined;
		vscode.window.showInformationMessage(`🎬 Debug Timeline: Recording stopped (${eventCount} events)`);
	});

	const openCommand = vscode.commands.registerCommand('debugTimeline.open', async () => {
		const panel = vscode.window.createWebviewPanel(
			'debugTimeline',
			'Debug Timeline',
			vscode.ViewColumn.One,
			{
				enableScripts: true,
				localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'media')]
			}
		);

		panel.webview.html = getWebviewContent(panel.webview, context.extensionUri);
		panel.onDidDispose(() => {
			// Handle panel disposal
		});
	});

	const exportCommand = vscode.commands.registerCommand('debugTimeline.export', () => {
		vscode.window.showInformationMessage('🎬 Debug Timeline: Exporting session...');
		// Implement export logic
	});

	const clearCommand = vscode.commands.registerCommand('debugTimeline.clear', () => {
		eventCount = 0;
		vscode.window.showInformationMessage('🎬 Debug Timeline: Events cleared');
	});

	context.subscriptions.push(
		statusBarItem,
		startCommand,
		stopCommand,
		openCommand,
		exportCommand,
		clearCommand
	);

	// Auto-start if configured
	const config = vscode.workspace.getConfiguration('debugTimeline');
	if (config.get('autoStart')) {
		vscode.commands.executeCommand('debugTimeline.start');
	}
}

function getWebviewContent(webview: vscode.Webview, extensionUri: vscode.Uri) {
	return `<!DOCTYPE html>
<html lang="en">
<head>
	<meta charset="UTF-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<title>Debug Timeline</title>
	<style>
		body {
			font-family: var(--vscode-font-family);
			padding: 20px;
			color: var(--vscode-foreground);
			background-color: var(--vscode-editor-background);
		}
		h1 { color: var(--vscode-editor-foreground); }
		.button {
			background-color: var(--vscode-button-background);
			color: var(--vscode-button-foreground);
			border: none;
			padding: 10px 20px;
			margin: 5px;
			border-radius: 4px;
			cursor: pointer;
		}
		.button:hover {
			background-color: var(--vscode-button-hoverBackground);
		}
	</style>
</head>
<body>
	<h1>🎬 Debug Timeline Tool</h1>
	<p>Visual timeline debugging for your applications</p>
	<button class="button" onclick="alert('Timeline view coming soon!')">Open Timeline</button>
</body>
</html>`;
}

export function deactivate() {
	console.log('Debug Timeline Tool deactivated');
}
