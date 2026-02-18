# Trello Copilot

Trello Copilot is a VS Code extension that integrates Trello card context directly into GitHub Copilot. It allows you to quickly fetch Trello card details, descriptions, checklists, and recent comments, and turn them into chat-ready context for your AI interactions.

## Features

- **Trello Chat Participant**: Mention `@trello` in the Chat view to interact with Trello.
- **Attach Card Context**: Use `@trello /attach <card-url>` to fetch full card details (Title, Description, Labels, Due Date, Checklists, and Recent Comments) and format them as Markdown for Copilot.
- **Copy to Clipboard**: Whenever context is fetched, it is automatically copied to your clipboard for easy pasting into other chat prompts.
- **Secure Credentials**: Uses VS Code's Secret Storage to keep your Trello API Key and Token safe.

## Getting Started

### 1. Get Trello Credentials
To use this extension, you need a Trello API Key and an API Token.
- Visit [Trello Power-Up Admin Dashboard](https://trello.com/app-key) to get your API Key.
- Follow the instructions on that page to generate a personal Token.

### 2. Configure the Extension
Open the Command Palette (`Ctrl+Shift+P` or `Cmd+Shift+P`) and run:
- **Trello: Set Credentials**: Enter your Trello API Key and Token when prompted.

You can also use:
- **Trello: Clear Credentials**: To remove your stored Trello credentials.

### 3. Usage
In the Copilot Chat view:
1. Type `@trello /attach ` followed by a Trello card URL (e.g., `https://trello.com/c/v9eqAHMX/...`) or a card's shortLink/ID.
2. The extension will fetch the card data and display it as a formatted Markdown block.
3. The content is also copied to your clipboard.

## Extension Commands

This extension contributes the following commands:

* `trello.setCredentials`: Set Trello API Key and Token.
* `trello.clearCredentials`: Clear Trello API Key and Token.

## Release Notes

### 0.0.1
- Initial release with `@trello` chat participant and `/attach` command.
- Support for fetching card details, checklists, and recent comments.
- Secure secret storage for Trello credentials.
- Automatic clipboard copy of fetched context.

---

**Enjoy!**
