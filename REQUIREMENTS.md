## 1. Wymagania wizualne (Visual Requirements)

### [ ] Spójny i nowoczesny interfejs użytkownika

        File: styles/_variables

### [ ] Pełna responsywność aplikacji

        All files

### [ ] Animacje i efekty przejścia

        File: components/chat/FriendsSidebar.module Line: 68-69

### [ ] Wizualny feedback dla interakcji użytkownika

        File: components/post/PostFooter Line: 53

### [ ] Estetyczne wykorzystanie SCSS

        File: styles/_variables Line: 57-66

### [ ] Wykorzystanie wbudowanych komponentów

        File: components/navbar/Search Line: 68-76

## 2. Wymagania techniczne (Technical Requirements)

### [ ] Implementacja podstawowych hooków React (useState, useEffect, useContext)

        File: contexts/UserContext Line: 41,51,124

### [ ] Tworzenie i implementacja custom hooków

        File: hooks/useOutsideClick
        File: components/navbar/NotificationMenu Line:13

### [ ] Wykorzystanie biblioteki React Router

        File: components/guards/GuestGuard Line: 24

### [ ] Implementacja zarządzania stanem (Context API lub Redux)

        File: app/layout Line: 42-56 (Widoczna struktura wielu Providerów)

### [-] Obsługa zapytań API (fetch lub axios)

        ---

### [ ] Implementacja technik optymalizacyjnych (memoizacja, lazy loading)

        File: contexts/PostsContext Line: 112

### [ ] Wykorzystanie wzorców kompozycji komponentów

        File: components/navbar/Navbar Line: 12-24

### [ ] Implementacja obsługi formularzy i walidacji

        File: app/(auth)/login/page Line: 20-28,61-96

### [ ] Konsekwentny styl kodu (konwencje nazewnictwa, formatowanie)

        All files

## 3. Wymagania dodatkowe (Additional Requirements)

### [-] Integracja GraphQL z Apollo Client w aplikacji React

        ---

### [-] Wykorzystanie React Query lub SWR do efektywnego zarządzania zapytaniami API

        ---

### [/] Implementacja testów komponentów z React Testing Library

        Dir: tests/

### [-] Dokumentacja komponentów z użyciem Storybook

        ---

### [ ] Inne rzeczy nie pokazywane na zajęciach

        File: contexts/PostsContexts Line: 41
        File: components/ToastContainer Line: 18-31

## 4. Project-specific Requirements

### [ ] Mechanizm trwałej sesji / Cykl życia użytkownika / Protected Routes

        File: app/(auth)/login/page Line: 44-45
        File: contexts/UserContext Line: 51-57
        File: components/guards/LoginGuard Line: 18-23

### [ ] Zarządzanie danymi / Formularze wieloetapowe / Dynamiczne profile (Routing)

        File: app/(auth)/register/page Line: 69-78
        File: app/profile/[:userId]/page Line: 15

### [ ] System relacji (znajomi/obserwowanie) / Filtrowanie treści

        File: components/profile/ToggleRelationButton Line: 28-59
        File: lib/db Line: 818-861

### [ ] Infinite Scroll / Wirtualizacja listy / Dynamiczne typy postów

        File: components/InfiniteScroll Line: 57-75
        File: components/posts/PostContent Line: 5-28

### [ ] Optimistic UI (Polubienie, Komentarz) / Rollback

        File: hooks/useActions
        File: contexts/reducers/postsReducer

### [ ] Moduł czatu / Synchronizacja stanu globalnego

        File: components/chat/
        File: useLSEvents

### [ ] Moduł wydarzeń / Sortowanie chronologiczne / Real-time participants

        File: app/events
        File: components/events/EventCard

### [ ] System powiadomień / Agregacja zdarzeń / Status przeczytania

        File: lib/db Line: 760-781
        File: useLSEvents

### [ ] Panel administracyjny / Moderacja treści / Natychmiastowa aktualizacja widoku

        File: app/admin/page
        File: components/admin/
