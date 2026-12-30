/** Lets the menu open the chat panel, which is mounted outside the page tree. */
export const OPEN_CHAT_EVENT = "dreamlab:open-chat";

export const openChat = () => window.dispatchEvent(new Event(OPEN_CHAT_EVENT));
