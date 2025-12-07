
'use client';

import React, { createContext, useState, ReactNode, useContext } from 'react';

interface ChatContextType {
  isWidgetOpen: boolean;
  setIsWidgetOpen: (isOpen: boolean) => void;
  activeChatId: string | null;
  setActiveChatId: (chatId: string | null) => void;
  openChat: (chatId: string) => void;
}

export const ChatContext = createContext<ChatContextType>({
  isWidgetOpen: false,
  setIsWidgetOpen: () => {},
  activeChatId: null,
  setActiveChatId: () => {},
  openChat: () => {},
});

export const useChatContext = () => {
    const context = useContext(ChatContext);
    if (!context) {
        throw new Error('useChatContext must be used within a ChatProvider');
    }
    return context;
}

export const ChatProvider = ({ children }: { children: ReactNode }) => {
  const [isWidgetOpen, setIsWidgetOpen] = useState(false);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);

  const openChat = (chatId: string) => {
    setActiveChatId(chatId);
    setIsWidgetOpen(true);
  };

  return (
    <ChatContext.Provider
      value={{ isWidgetOpen, setIsWidgetOpen, activeChatId, setActiveChatId, openChat }}
    >
      {children}
    </ChatContext.Provider>
  );
};
