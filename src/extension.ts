// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';

const SECRET_KEY = 'trello.apiKey';
const SECRET_TOKEN = 'trello.apiToken';

export function activate(context: vscode.ExtensionContext) {
	context.subscriptions.push(
		vscode.commands.registerCommand('trello.setCredentials', async () => {
			const key = await vscode.window.showInputBox({
				prompt: 'Trello API Key',
				ignoreFocusOut: true,
			});
			if (!key) return;

			const token = await vscode.window.showInputBox({
				prompt: 'Trello API Token',
				password: true,
				ignoreFocusOut: true,
			});
			if (!token) return;

			await context.secrets.store(SECRET_KEY, key);
			await context.secrets.store(SECRET_TOKEN, token);
			vscode.window.showInformationMessage('Trello credentials saved.');
		}),

		vscode.commands.registerCommand('trello.clearCredentials', async () => {
			await context.secrets.delete(SECRET_KEY);
			await context.secrets.delete(SECRET_TOKEN);
			vscode.window.showInformationMessage('Trello credentials cleared.');
		})
	);

	const participant = vscode.chat.createChatParticipant('trello', async (request, _ctx, stream, token) => {
		const cmd = request.command ?? '';
		const text = (request.prompt ?? '').trim();

		if (cmd !== 'attach') {
			stream.markdown(`Use \`@trello /attach <card url or shortLink>\``);
			return;
		}

		const key = await context.secrets.get(SECRET_KEY);
		const apiToken = await context.secrets.get(SECRET_TOKEN);
		if (!key || !apiToken) {
			stream.markdown(`No Trello credentials yet. Run **Trello: Set Credentials**.`);
			return;
		}

		const idOrShortLink = extractCardIdOrShortLink(text);
		if (!idOrShortLink) {
			stream.markdown(`Give me a Trello card URL (like \`https://trello.com/c/<shortLink>/...\`) or a card id/shortLink.`);
			return;
		}

		const card = await fetchTrelloCard(idOrShortLink, key, apiToken, token);
		const checklists = await fetchTrelloChecklists(card.id, key, apiToken, token);

		const contextPack = toContextPack(card, checklists);

		// Output as a clean block user can paste or keep in the thread
		stream.markdown(contextPack);

		// Optional: also copy to clipboard automatically
		await vscode.env.clipboard.writeText(stripMarkdownFence(contextPack));
		stream.markdown(`\n\n_Copied to clipboard._`);
	});

	context.subscriptions.push(participant);
}

function extractCardIdOrShortLink(input: string): string | null {
	if (!input) return null;

	// URL like https://trello.com/c/v9eqAHMX/20-something
	const m = input.match(/trello\.com\/c\/([a-zA-Z0-9]+)/);
	if (m?.[1]) return m[1];

	// raw id or shortLink
	if (/^[a-zA-Z0-9]{8,}$/.test(input)) return input;

	return null;
}

async function fetchTrelloCard(idOrShortLink: string, key: string, tokenStr: string, cancel: vscode.CancellationToken) {
	const url = new URL(`https://api.trello.com/1/cards/${encodeURIComponent(idOrShortLink)}`);
	url.searchParams.set('key', key);
	url.searchParams.set('token', tokenStr);
	url.searchParams.set('fields', 'name,desc,due,labels,url,shortLink,idList');

	// recent comments (actions)
	url.searchParams.set('actions', 'commentCard');
	url.searchParams.set('actions_limit', '5');
	url.searchParams.set('action_fields', 'data,text,date,idMemberCreator');

	const res = await fetch(url.toString(), { signal: cancelToAbortSignal(cancel) });
	if (!res.ok) throw new Error(`Trello card fetch failed: ${res.status} ${res.statusText}`);
	return res.json() as Promise<any>;
}

async function fetchTrelloChecklists(cardId: string, key: string, tokenStr: string, cancel: vscode.CancellationToken) {
	const url = new URL(`https://api.trello.com/1/cards/${encodeURIComponent(cardId)}/checklists`);
	url.searchParams.set('key', key);
	url.searchParams.set('token', tokenStr);

	const res = await fetch(url.toString(), { signal: cancelToAbortSignal(cancel) });
	if (!res.ok) return [];
	return res.json() as Promise<any[]>;
}

function toContextPack(card: any, checklists: any[]): string {
	const labels = (card.labels ?? []).map((l: any) => l.name).filter(Boolean);
	const due = card.due ? new Date(card.due).toISOString().slice(0, 10) : null;

	const checklistMd = (checklists ?? [])
		.map((cl: any) => {
			const items = (cl.checkItems ?? []).map((i: any) => `- [${i.state === 'complete' ? 'x' : ' '}] ${i.name}`).join('\n');
			return items ? `### ${cl.name}\n${items}\n` : null;
		})
		.filter(Boolean)
		.join('\n');

	const comments = (card.actions ?? []).map((a: any) => `- ${a.date?.slice(0, 10)}: ${a.data?.text ?? ''}`).join('\n');

	const parts: string[] = [
		'```md',
		`# Trello Context`,
		`**Title:** ${card.name}`,
	];
	if (card.url) parts.push(`**URL:** ${card.url}`);
	if (labels.length) parts.push(`**Labels:** ${labels.join(', ')}`);
	if (due) parts.push(`**Due:** ${due}`);
	if (card.desc) { parts.push('', `## Description`, card.desc); }
	if (checklists?.length) { parts.push('', `## Checklists`, checklistMd); }
	if (comments) { parts.push('', `## Recent comments`, comments); }
	parts.push('```');
	return parts.join('\n');
}

function stripMarkdownFence(md: string) {
	return md.replace(/^```md\s*/m, '').replace(/```$/m, '').trim();
}

function cancelToAbortSignal(token: vscode.CancellationToken): AbortSignal {
	const controller = new AbortController();
	token.onCancellationRequested(() => controller.abort());
	return controller.signal;
}


// This method is called when your extension is deactivated
export function deactivate() { }
