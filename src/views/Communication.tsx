import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  Search,
  MessageSquare,
  Bell,
  PhoneCall,
  MoreVertical,
  Plus,
  Paperclip,
  Image as ImageIcon,
  Megaphone,
  Sparkles,
  Inbox
} from 'lucide-react';
import { cn } from '../lib/utils';

export default function Communication() {
  const [activeTab, setActiveTab] = useState<'chat' | 'announcements'>('chat');
  const [currentUser] = useState<any>(() => {
    const saved = localStorage.getItem('edulink_user');
    return saved ? JSON.parse(saved) : null;
  });

  // Chat State
  const [contacts, setContacts] = useState<any[]>([]);
  const [activeContact, setActiveContact] = useState<any>(null);
  const [messagesList, setMessagesList] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Announcement State
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annCategory, setAnnCategory] = useState<'GENERAL' | 'URGENTE' | 'ACADEMICO' | 'EVENTO'>('GENERAL');

  const chatEndRef = useRef<HTMLDivElement>(null);
  const prevUnreadCount = useRef(0);
  const prevMessagesLength = useRef(0);

  // Fetch contacts on load
  const fetchContacts = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch(`http://localhost:3001/api/messages/contacts?userId=${currentUser.id}&userType=${currentUser.user_type}`);
      const data = await res.json();
      setContacts(data);

      const currentUnread = data.reduce((acc: number, c: any) => acc + (c.unread || 0), 0);
      if (currentUnread > prevUnreadCount.current) {
        const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2354/2354-preview.mp3?v=nocache'); // Pop brillante estilo iMessage
        audio.play().catch(e => console.error("Audio play failed:", e));
      }
      prevUnreadCount.current = currentUnread;

      if (data.length > 0 && !activeContact) {
        setActiveContact(data[0]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Fetch message history for selected contact
  const fetchMessages = async (contactId: number) => {
    if (!currentUser) return;
    try {
      const res = await fetch(`http://localhost:3001/api/messages/${contactId}?userId=${currentUser.id}`);
      const data = await res.json();
      setMessagesList(data);

      if (data.length > prevMessagesLength.current && prevMessagesLength.current !== 0) {
        const lastMsg = data[data.length - 1];
        if (lastMsg && lastMsg.sender_id !== currentUser.id) {
          const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2354/2354-preview.mp3?v=nocache'); // Pop brillante estilo iMessage
          audio.play().catch(e => console.error("Audio play failed:", e));
        }
      }
      prevMessagesLength.current = data.length;
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, [currentUser]);

  useEffect(() => {
    if (activeContact) {
      prevMessagesLength.current = 0;
      fetchMessages(activeContact.id);
      
      // Setup periodic polling for real-time chat feel
      const interval = setInterval(() => {
        fetchMessages(activeContact.id);
        // Also refresh contacts to update last message preview and unread badges
        fetchContacts();
      }, 3000);

      return () => clearInterval(interval);
    }
  }, [activeContact]);

  // Scroll to chat bottom on new messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messagesList]);

  // Send message
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newMessage.trim() || !activeContact || !currentUser) return;

    try {
      const res = await fetch('http://localhost:3001/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderId: currentUser.id,
          receiverId: activeContact.id,
          content: newMessage
        })
      });
      if (res.ok) {
        setNewMessage('');
        fetchMessages(activeContact.id);
        fetchContacts();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Publish Announcement
  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annContent.trim() || !currentUser) return;

    try {
      const res = await fetch('http://localhost:3001/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: annTitle,
          content: annContent,
          category: annCategory,
          authorId: currentUser.id
        })
      });
      if (res.ok) {
        setAnnTitle('');
        setAnnContent('');
        setAnnCategory('GENERAL');
        // Notify dashboard to update immediately
        window.dispatchEvent(new CustomEvent('announcement-posted'));
        alert('Anuncio publicado correctamente en la cartelera escolar.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Filter contacts by search query
  const filteredContacts = contacts.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const isAdmin = currentUser?.user_type === 'admin';

  return (
    <div className="h-[calc(100vh-140px)] flex flex-col gap-4">
      {/* Navigation Tabs - Premium Glassmorphism styling */}
      {isAdmin && (
        <div className="flex gap-2 p-1.5 bg-surface-low border border-outline-variant rounded-2xl w-fit shadow-sm">
          <button
            onClick={() => setActiveTab('chat')}
            className={cn(
              "flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black tracking-wider uppercase transition-all",
              activeTab === 'chat'
                ? "bg-primary text-on-primary shadow-md shadow-primary/20 scale-[1.02]"
                : "text-on-surface-variant hover:text-primary hover:bg-surface-high"
            )}
          >
            <MessageSquare className="h-4 w-4" />
            Mensajería Privada
          </button>
          <button
            onClick={() => setActiveTab('announcements')}
            className={cn(
              "flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black tracking-wider uppercase transition-all",
              activeTab === 'announcements'
                ? "bg-primary text-on-primary shadow-md shadow-primary/20 scale-[1.02]"
                : "text-on-surface-variant hover:text-primary hover:bg-surface-high"
            )}
          >
            <Megaphone className="h-4 w-4" />
            Publicar Anuncios
          </button>
        </div>
      )}

      {activeTab === 'chat' ? (
        <div className="flex-grow flex flex-col md:flex-row gap-6 overflow-hidden">
          {/* Sidebar - Contacts */}
          <div className="w-full md:w-80 flex flex-col gap-4 flex-shrink-0">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-primary">Mensajes</h2>
              <span className="text-[10px] font-black text-secondary bg-secondary/10 px-2.5 py-1 rounded-full uppercase tracking-wider">
                {contacts.length} Contactos
              </span>
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-variant" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar conversaciones..."
                className="w-full pl-10 pr-4 py-2.5 bg-surface-container-lowest border border-outline-variant rounded-xl text-sm outline-none focus:ring-1 focus:ring-primary shadow-sm font-medium"
              />
            </div>

            <div className="flex-grow overflow-y-auto custom-scrollbar space-y-1 pr-2">
              {filteredContacts.map((contact) => {
                const isActive = activeContact?.id === contact.id;
                return (
                  <div
                    key={contact.id}
                    onClick={() => setActiveContact(contact)}
                    className={cn(
                      "p-3 rounded-xl cursor-pointer transition-all flex gap-3 group relative border",
                      isActive
                        ? "bg-primary/5 border-primary/20"
                        : "border-transparent hover:bg-surface-low hover:border-outline-variant"
                    )}
                  >
                    <div className="relative flex-shrink-0">
                      <div className="h-12 w-12 rounded-xl bg-surface-high border border-outline-variant flex items-center justify-center font-bold text-primary text-sm overflow-hidden ring-2 ring-transparent group-hover:ring-primary/20 transition-all">
                        <img
                          src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${contact.name}&backgroundColor=f1f5f9`}
                          alt={contact.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      {contact.online && (
                        <div className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 bg-secondary rounded-full border-2 border-surface-container-lowest" />
                      )}
                    </div>
                    <div className="flex-grow min-w-0">
                      <div className="flex justify-between items-center mb-0.5">
                        <h4 className={cn(
                          "text-sm truncate tracking-tight",
                          isActive ? "font-black text-primary" : "font-bold text-primary/95"
                        )}>{contact.name}</h4>
                        <span className="text-[10px] text-on-surface-variant font-medium whitespace-nowrap">{contact.time}</span>
                      </div>
                      <p className="text-[10px] text-primary/60 font-bold uppercase tracking-wider mb-1">{contact.role}</p>
                      <div className="flex justify-between items-center">
                        <p className={cn(
                          "text-xs truncate",
                          contact.unread > 0 ? "font-bold text-primary" : "text-on-surface-variant font-medium"
                        )}>{contact.lastMsg}</p>
                        {contact.unread > 0 && (
                          <span className="h-4 min-w-[16px] px-1 bg-secondary text-on-secondary rounded-full text-[9px] font-black flex items-center justify-center ml-2 shadow-sm animate-pulse">
                            {contact.unread}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              {filteredContacts.length === 0 && (
                <div className="text-center py-12 text-on-surface-variant text-xs font-medium">
                  No se encontraron contactos.
                </div>
              )}
            </div>
          </div>

          {/* Main Chat Area */}
          <div className="flex-grow bg-surface-container-lowest border border-outline-variant rounded-2xl flex flex-col overflow-hidden shadow-xl">
            {activeContact ? (
              <>
                {/* Chat Header */}
                <div className="px-6 py-4 border-b border-outline-variant bg-surface-low/30 flex items-center justify-between flex-shrink-0">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-lg bg-surface-high border border-outline-variant flex items-center justify-center font-bold text-primary text-xs overflow-hidden">
                      <img
                        src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${activeContact.name}&backgroundColor=f1f5f9`}
                        alt={activeContact.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-primary">{activeContact.name}</h3>
                      <div className="flex items-center gap-1.5">
                        <div className="h-1.5 w-1.5 rounded-full bg-secondary" />
                        <span className="text-[10px] text-on-surface-variant font-medium">En línea</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button className="p-2.5 hover:bg-surface-high rounded-xl text-on-surface-variant hover:text-primary transition-colors border border-transparent hover:border-outline-variant">
                      <PhoneCall className="h-4 w-4" />
                    </button>
                    <button className="p-2.5 hover:bg-surface-high rounded-xl text-on-surface-variant hover:text-primary transition-colors border border-transparent hover:border-outline-variant">
                      <MoreVertical className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Messages Body */}
                <div className="flex-grow p-8 overflow-y-auto space-y-6 custom-scrollbar bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:20px_20px]">
                  {messagesList.length > 0 ? (
                    messagesList.map((msg, index) => {
                      const isMe = msg.sender_id === currentUser.id;
                      const timeStr = new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                      
                      return (
                        <div
                          key={msg.id || index}
                          className={cn(
                            "flex gap-4 max-w-[80%] items-end",
                            isMe ? "ml-auto flex-row-reverse" : ""
                          )}
                        >
                          <div className={cn(
                            "h-7 w-7 rounded-lg overflow-hidden border border-outline-variant bg-surface-high flex-shrink-0 flex items-center justify-center font-bold text-[9px] text-primary",
                            isMe ? "bg-primary text-on-primary border-transparent" : ""
                          )}>
                            {isMe ? 'Yo' : activeContact.name.substring(0,2).toUpperCase()}
                          </div>
                          <div className="space-y-1">
                            <div className={cn(
                              "p-4 border rounded-2xl leading-relaxed font-medium text-sm shadow-sm",
                              isMe
                                ? "bg-primary text-on-primary border-transparent rounded-tr-none"
                                : "bg-surface-low border-outline-variant text-primary rounded-tl-none"
                            )}>
                              <p>{msg.content}</p>
                            </div>
                            <span className={cn(
                              "text-[10px] text-on-surface-variant font-medium block",
                              isMe ? "text-right mr-1" : "ml-1"
                            )}>
                              {timeStr}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center">
                      <div className="p-4 bg-surface-low rounded-full border border-outline-variant text-primary mb-3">
                        <Inbox className="h-8 w-8" />
                      </div>
                      <p className="text-sm font-bold text-primary">Comienza la conversación</p>
                      <p className="text-xs text-on-surface-variant mt-1">Envía un mensaje privado de forma segura.</p>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Chat Input */}
                <form
                  onSubmit={handleSendMessage}
                  className="px-6 py-4 bg-surface-low/50 border-t border-outline-variant flex-shrink-0"
                >
                  <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-2 flex items-end gap-2 shadow-inner focus-within:ring-2 focus-within:ring-primary/20 transition-all">
                    <div className="flex items-center gap-1 mb-1 ml-1 text-on-surface-variant">
                      <button type="button" className="p-2 hover:bg-surface-high rounded-lg transition-colors">
                        <Paperclip className="h-4 w-4" />
                      </button>
                      <button type="button" className="p-2 hover:bg-surface-high rounded-lg transition-colors">
                        <ImageIcon className="h-4 w-4" />
                      </button>
                    </div>
                    <textarea
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage();
                        }
                      }}
                      placeholder="Escribe tu mensaje aquí..."
                      className="flex-grow py-3 px-2 text-sm outline-none bg-transparent resize-none h-12 max-h-32 font-medium custom-scrollbar"
                    />
                    <button
                      type="submit"
                      disabled={!newMessage.trim()}
                      className={cn(
                        "p-3 rounded-xl shadow-lg transition-all group",
                        newMessage.trim()
                          ? "bg-primary text-on-primary hover:opacity-90 shadow-primary/20"
                          : "bg-surface-high text-on-surface-variant shadow-none cursor-not-allowed"
                      )}
                    >
                      <Send className="h-4 w-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </button>
                  </div>
                  <p className="text-center text-[10px] text-on-surface-variant mt-2 font-medium">
                    Presiona <span className="font-black">Enter</span> para enviar, <span className="font-black">Shift + Enter</span> para nueva línea.
                  </p>
                </form>
              </>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center">
                <p className="text-sm font-bold text-primary">No hay conversación activa</p>
                <p className="text-xs text-on-surface-variant mt-1">Selecciona un contacto en la lista izquierda para iniciar.</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Tab - Announcements (Visible only for admin) */
        <div className="flex-grow bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-xl p-8 overflow-y-auto custom-scrollbar max-w-4xl mx-auto w-full">
          <div className="flex items-center gap-3 mb-6 border-b border-outline-variant pb-4">
            <div className="p-3 bg-primary/10 rounded-2xl text-primary shadow-inner">
              <Megaphone className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-black text-primary tracking-tight">Publicar Nuevo Anuncio</h2>
              <p className="text-xs text-on-surface-variant font-medium mt-0.5">
                Los comunicados se publicarán en tiempo real en la cartelera del Panel de Control de directivos y profesores.
              </p>
            </div>
          </div>

          <form onSubmit={handlePublishAnnouncement} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-black text-primary uppercase tracking-wider">Título del Anuncio</label>
                <input
                  type="text"
                  required
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="Ej: Suspensión de Labores por Consejo Técnico"
                  className="w-full px-4 py-3 bg-surface-low border border-outline-variant rounded-xl text-sm outline-none focus:ring-1 focus:ring-primary shadow-sm font-medium"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-primary uppercase tracking-wider">Categoría / Importancia</label>
                <select
                  value={annCategory}
                  onChange={(e: any) => setAnnCategory(e.target.value)}
                  className="w-full px-4 py-3 bg-surface-low border border-outline-variant rounded-xl text-sm outline-none focus:ring-1 focus:ring-primary shadow-sm font-bold text-primary"
                >
                  <option value="GENERAL">General</option>
                  <option value="URGENTE">Urgente</option>
                  <option value="ACADEMICO">Académico</option>
                  <option value="EVENTO">Evento</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-black text-primary uppercase tracking-wider">Contenido / Cuerpo del Comunicado</label>
              <textarea
                required
                value={annContent}
                onChange={(e) => setAnnContent(e.target.value)}
                placeholder="Escribe aquí el texto detallado que verán los usuarios..."
                className="w-full px-4 py-4 bg-surface-low border border-outline-variant rounded-xl text-sm outline-none focus:ring-1 focus:ring-primary shadow-sm font-medium h-48 resize-none custom-scrollbar"
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-outline-variant">
              <button
                type="button"
                onClick={() => {
                  setAnnTitle('');
                  setAnnContent('');
                  setAnnCategory('GENERAL');
                }}
                className="px-6 py-3 border border-outline-variant rounded-xl text-xs font-bold text-on-surface-variant hover:bg-surface-low transition-colors"
              >
                Limpiar Formulario
              </button>
              <button
                type="submit"
                className="flex items-center gap-2 px-6 py-3 bg-primary text-on-primary rounded-xl text-xs font-bold hover:opacity-90 transition-all shadow-lg shadow-primary/20 scale-[1.02]"
              >
                <Sparkles className="h-4 w-4" />
                Publicar en Cartelera
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
