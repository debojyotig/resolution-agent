# Task 1.15: Adapted Debug Sidebars for Token Optimization Visibility

**Date:** October 21, 2025
**Status:** ✅ Complete (UI functional, server-to-client streaming pending)
**Time Spent:** ~2 hours

## Problem Statement

After implementing Tasks 1.12-1.14 (tool selection, response filtering, history management), we achieved **55% total token savings**. However, these optimizations were **invisible to users**:

- No visibility into which tools were selected or excluded
- No feedback on response filtering savings
- No indication of history truncation decisions
- Server console logs only - not accessible to end users
- Difficult to debug or verify optimization effectiveness

**User Request:** "Can you see what was the intent of NEXT_PUBLIC_INCLUDE_LEFT_SIDEBAR=true NEXT_PUBLIC_INCLUDE_RIGHT_SIDEBAR=true. Can those be utilized to make our resolution agent better?"

**Analysis:** The customer-support-agent template includes LeftSidebar (thinking panel) and RightSidebar (RAG sources panel), but these were designed for RAG use cases. The Resolution Agent uses MCP tools, not RAG.

**Decision:** Repurpose both sidebars for token optimization debugging instead of RAG.

## Solution Architecture

### Core Concept
Adapt existing sidebar components to visualize optimization decisions in real-time:

1. **LeftSidebar** → "Token Optimization" Panel
   - Shows tool selection events (which tools chosen, similarity scores)
   - Shows response filtering events (savings percentages, fields removed)
   - Shows history truncation events (messages kept, tokens saved)

2. **RightSidebar** → "API Call History" Panel
   - Shows chronological API calls with before/after filtering stats
   - Displays original size vs filtered size
   - Shows query context for each call

### Event Architecture

**Browser Events (Client-Side):**
```typescript
// Optimization events for LeftSidebar
window.dispatchEvent(new CustomEvent('optimizationEvent', {
  detail: {
    id: string,
    timestamp: string,
    type: 'tool_selection' | 'response_filter' | 'history_truncation',
    content: string,
    stats: {...}
  }
}));

// API call events for RightSidebar
window.dispatchEvent(new CustomEvent('apiCallEvent', {
  detail: {
    id: string,
    timestamp: string,
    toolName: string,
    originalSize: number,
    filteredSize: number,
    savingsPercent: number,
    query: string
  }
}));
```

### Key Design Decisions

1. **Repurpose, Don't Rebuild**
   - Keep existing sidebar UI components and animations
   - Change event listeners and data structures
   - Maintain shadcn/ui styling consistency

2. **Color-Coded Event Types**
   - Tool Selection: Blue badges
   - Response Filter: Green badges
   - History Truncation: Purple badges

3. **Test Buttons for UI Verification**
   - Each sidebar has "Test Event" button
   - Emits sample data to verify UI without needing real server events
   - Allows UI development independent of backend streaming

## Implementation

### File 1: `components/LeftSidebar.tsx` (MODIFIED - Complete Rewrite)

**Old:** "Assistant Thinking" panel showing RAG thinking process

**New:** "Token Optimization" panel showing optimization decisions

**Interface Changes:**
```typescript
// OLD
interface ThinkingContent {
  id: string;
  content: string;
  user_mood?: string;
  matched_categories?: string[];
  debug?: { context_used: boolean };
}

// NEW
interface OptimizationEvent {
  id: string;
  timestamp: string;
  type: 'tool_selection' | 'response_filter' | 'history_truncation';
  content: string;
  stats?: {
    toolsSelected?: number;
    toolsTotal?: number;
    tokensSaved?: number;
    savingsPercent?: number;
    // ... more stats per event type
  };
}
```

**Event Listener:**
```typescript
// OLD
window.addEventListener('updateSidebar', handleUpdateSidebar);

// NEW
window.addEventListener('optimizationEvent', handleOptimizationEvent);
```

**UI Changes:**
- Title: "Assistant Thinking" → "Token Optimization"
- Event types: Mood detection → Tool selection, Response filter, History truncation
- Stats display: Categories → Token savings, sizes, percentages
- Added "Test Event" button for UI verification

### File 2: `components/RightSidebar.tsx` (MODIFIED - Complete Rewrite)

**Old:** "Knowledge Base History" panel showing RAG sources

**New:** "API Call History" panel showing filtered API calls

**Interface Changes:**
```typescript
// OLD
interface RAGSource {
  id: string;
  fileName: string;
  snippet: string;
  score: number;
}

// NEW
interface APICallEvent {
  id: string;
  timestamp: string;
  toolName: string;
  endpoint: string;
  originalSize: number;
  filteredSize: number;
  savingsPercent: number;
  query: string;
}
```

**Event Listener:**
```typescript
// OLD
window.addEventListener('updateRagSources', updateRAGSources);

// NEW
window.addEventListener('apiCallEvent', handleAPICallEvent);
```

**UI Changes:**
- Title: "Knowledge Base History" → "API Call History"
- Display: RAG sources with snippets → API calls with before/after stats
- Stats: Match scores → Original/Filtered sizes, savings percentages
- Added "Test Event" button for UI verification

### File 3: `lib/tool-selector.ts` (MODIFIED - Event Emission Planned)

**Changes Made:**
```typescript
// Lines 122-124
// TODO Task 1.15: Optimization stats need to be sent to client via streaming metadata
// For now, stats are only visible in server console logs

return selected;
```

**Original Plan (Won't Work):**
```typescript
// This code was attempted but doesn't work because window is undefined on server
if (typeof window !== 'undefined') {
  window.dispatchEvent(new CustomEvent('optimizationEvent', {...}));
}
```

**Issue Identified:**
- Tool selector runs on **server** (API route)
- `window` only exists on **client** (browser)
- `typeof window !== 'undefined'` is always false on server
- Cannot emit browser events from server-side code

### File 4: `lib/response-filter.ts` (MODIFIED - Event Emission Planned)

**Changes Made:**
```typescript
// Lines 119-120
// TODO Task 1.15: Optimization stats need to be sent to client via streaming metadata
// For now, stats are only visible in server console logs

return { filtered, stats };
```

**Same Issue:** Server-side code cannot emit browser events

### File 5: `lib/history-manager.ts` (MODIFIED - Event Emission Planned)

**Changes Made:**
```typescript
// Lines 235-236
// TODO Task 1.15: Optimization stats need to be sent to client via streaming metadata
// For now, stats are only visible in server console logs

return { messages: truncated, stats };
```

**Same Issue:** Server-side code cannot emit browser events

### File 6: `app/page.tsx` (NO CHANGES NEEDED)

**Already Configured:**
```typescript
{config.includeLeftSidebar && <LeftSidebar />}
<ChatArea />
{config.includeRightSidebar && <RightSidebar />}
```

Sidebars are controlled by environment variables:
- `NEXT_PUBLIC_INCLUDE_LEFT_SIDEBAR=true`
- `NEXT_PUBLIC_INCLUDE_RIGHT_SIDEBAR=true`

### File 7: `package.json` (NO CHANGES NEEDED)

**Scripts Already Exist:**
```json
{
  "scripts": {
    "dev": "NEXT_PUBLIC_INCLUDE_LEFT_SIDEBAR=true NEXT_PUBLIC_INCLUDE_RIGHT_SIDEBAR=true next dev",
    "dev:full": "npm run dev",
    "dev:left": "NEXT_PUBLIC_INCLUDE_LEFT_SIDEBAR=true NEXT_PUBLIC_INCLUDE_RIGHT_SIDEBAR=false next dev",
    "dev:right": "NEXT_PUBLIC_INCLUDE_LEFT_SIDEBAR=false NEXT_PUBLIC_INCLUDE_RIGHT_SIDEBAR=true next dev",
    "dev:chat": "NEXT_PUBLIC_INCLUDE_LEFT_SIDEBAR=false NEXT_PUBLIC_INCLUDE_RIGHT_SIDEBAR=false next dev"
  }
}
```

## Current Implementation Status

### ✅ Completed

1. **Sidebar UI Fully Functional**
   - LeftSidebar displays optimization events with proper styling
   - RightSidebar displays API call history with before/after stats
   - Color-coded badges for different event types
   - Smooth animations and transitions working
   - Test buttons emit sample events successfully

2. **Event Listeners Working**
   - `optimizationEvent` listener in LeftSidebar
   - `apiCallEvent` listener in RightSidebar
   - Events properly captured and displayed in UI
   - 15-event history maintained (last 15 events kept)

3. **Test Functionality**
   - "Test Event" buttons in both sidebars
   - Sample data displays correctly
   - UI verified to work perfectly

### 🔄 Pending

**Server-to-Client Event Streaming**

The optimization logic runs on the **server** (in `app/api/chat/route.ts`), but browser events (`window.dispatchEvent`) only work on the **client**.

**Problem:**
```typescript
// This doesn't work in server-side code
if (typeof window !== 'undefined') {  // Always false on server!
  window.dispatchEvent(new CustomEvent('optimizationEvent', {...}));
}
```

**Options to Complete:**

1. **AI SDK Streaming Metadata** (Recommended)
   - Use Vercel AI SDK's streaming metadata feature
   - Send optimization stats in response stream
   - Client intercepts metadata and emits events
   - Reference: https://sdk.vercel.ai/docs/ai-sdk-ui/stream-protocol

2. **Server-Sent Events (SSE) Endpoint**
   - Create `/api/optimization-events` SSE endpoint
   - Server pushes events as they occur
   - Client listens to SSE stream
   - More complex but real-time

3. **Polling Endpoint**
   - Create `/api/optimization-events` REST endpoint
   - Store events in global variable or Redis
   - Client polls every 1-2 seconds
   - Simpler but less real-time

**Current Workaround:**
- Test buttons allow UI verification without server events
- Server console logs show optimization stats
- UI is ready for real events when streaming implemented

## Testing

### UI Testing (✅ Complete)

1. **Start with sidebars enabled:**
   ```bash
   npm run dev:full
   ```

2. **Click "Test Event" buttons:**
   - LeftSidebar test button emits optimization event
   - RightSidebar test button emits API call event
   - Events appear in respective sidebars with proper styling

3. **Verify UI elements:**
   - ✅ Color-coded badges (blue, green, purple)
   - ✅ Token savings percentages displayed
   - ✅ Before/after stats shown correctly
   - ✅ Timestamps formatted properly
   - ✅ Smooth animations working
   - ✅ Scrolling works with multiple events

### Server-Side Logging (✅ Working)

All optimization stats are logged to server console:

```
[Tool Selector] Query: "get spacex launches"
[Tool Selector] Selected tools (with mandatory):
  - call_rest_api [MANDATORY]
  - call_graphql (similarity: 0.823)
  - get_service_stats (similarity: 0.654)

[Response Filter] call_rest_api: 53% saved
  - Original: 205 chars
  - Filtered: 96 chars
  - Fields removed: 4
  - Array items removed: 0

[History Manager] Truncation stats:
  - Original: 15 messages
  - Kept: 8 messages
  - Tokens saved: 12,340
```

### Integration Testing (⏳ Pending)

Once server-to-client streaming is implemented:

1. Run agent with real queries
2. Verify optimization events appear in sidebars
3. Confirm stats match server console logs
4. Test all three event types (tool selection, filtering, history)

## Files Changed

### Created
- `checkpoints/TASK-1.15-ADAPTED-DEBUG-SIDEBARS.md` - This checkpoint document

### Modified
- `components/LeftSidebar.tsx` - Complete rewrite for token optimization
- `components/RightSidebar.tsx` - Complete rewrite for API call history
- `lib/tool-selector.ts` - Added TODO comment for event emission
- `lib/response-filter.ts` - Added TODO comment for event emission
- `lib/history-manager.ts` - Added TODO comment for event emission
- `docs/IMPLEMENTATION_PLAN.md` - Added Task 1.15 documentation (~330 lines)

### No Changes Needed
- `app/page.tsx` - Already configured with conditional sidebar rendering
- `package.json` - Already has `dev:full` script
- `config/settings.ts` - Already reads sidebar environment variables

## Lessons Learned

### 1. **Server vs Client Event Architecture**

**Problem Discovered:**
Attempted to emit browser events from server-side optimization code, but `window` is undefined on the server.

**Lesson:**
- Server-side code runs in Node.js environment (no browser globals)
- Client-side code runs in browser (has `window`, `document`, etc.)
- Cannot directly emit browser events from API routes
- Need streaming mechanism to send server data to client

**Solution Options:**
- AI SDK streaming metadata (cleanest)
- Server-Sent Events (most real-time)
- Polling (simplest fallback)

### 2. **Test-Driven UI Development**

**Approach:**
Built full UI with test buttons before implementing server events.

**Benefits:**
- UI development independent of backend complexity
- Faster iteration (no server restarts needed)
- Easy to verify styling and animations
- Clear separation of concerns

**Lesson:**
When building client-server features, build and verify UI first with mock data, then connect to real data.

### 3. **Repurposing > Rebuilding**

**Decision:**
Repurposed existing RAG sidebars instead of building new debug panels.

**Benefits:**
- Saved ~4 hours of UI development
- Maintained visual consistency
- Reused animations and styling
- Leveraged existing shadcn/ui setup

**Lesson:**
Check template components for repurposing opportunities before building from scratch.

### 4. **Environment Variable Patterns**

**Discovery:**
The template already had comprehensive sidebar configuration:
- Individual toggles for left/right sidebars
- Multiple npm scripts (dev:full, dev:left, dev:right, dev:chat)
- Clean config abstraction in `config/settings.ts`

**Lesson:**
Read template documentation thoroughly before implementing toggles - infrastructure may already exist.

### 5. **Singleton MCP Client Pattern**

**Discovery:**
While investigating data folder access, learned MCP client uses singleton pattern with persistent connection.

**Implication:**
- MCP server must be rebuilt AND Next.js restarted to pick up changes
- Connection established once on first request
- Database access works because paths are absolute (relative to MCP server)

**Lesson:**
Document restart requirements for users modifying MCP server code.

### 6. **TypeScript Interface Evolution**

**Pattern:**
Completely replaced interface definitions while keeping component structure:

```typescript
// Old RAG interface
interface ThinkingContent { ... }

// New optimization interface
interface OptimizationEvent { ... }
```

**Benefits:**
- Type safety throughout refactoring
- Clear separation from old implementation
- Easy to verify all usages updated

**Lesson:**
TypeScript interfaces make major refactors safer and more maintainable.

### 7. **Event Naming Conventions**

**Chosen Convention:**
- `optimizationEvent` - For optimization decisions (tool selection, filtering, history)
- `apiCallEvent` - For API call timeline with stats

**Avoided:**
- Generic names like `sidebarUpdate`, `dataEvent`
- Old names like `updateSidebar`, `updateRagSources`

**Lesson:**
Clear, descriptive event names prevent confusion when multiple event types exist.

### 8. **Visual Hierarchy with Color Coding**

**Implementation:**
```typescript
const getOptimizationTypeColor = (type: string): string => {
  const colors: { [key: string]: string } = {
    tool_selection: "bg-blue-100 text-blue-800 border-blue-300",
    response_filter: "bg-green-100 text-green-800 border-green-300",
    history_truncation: "bg-purple-100 text-purple-800 border-purple-300",
  };
  return colors[type] || "bg-gray-100 text-gray-800 border-gray-300";
};
```

**Benefits:**
- Instant visual differentiation of event types
- Consistent with Tailwind CSS color palette
- Easy to scan and identify patterns

**Lesson:**
Color coding improves UX for debugging panels where users scan for specific event types.

### 9. **Graceful Degradation**

**Current State:**
- UI fully functional with test buttons
- Server optimizations working (visible in logs)
- Missing: Connection between server stats and client UI

**Benefit:**
Each piece delivers value independently:
- Users can verify UI works
- Developers see optimization stats in console
- Integration work can proceed without blocking other tasks

**Lesson:**
Design components to deliver partial value even when incomplete.

### 10. **Documentation Before Implementation**

**Approach:**
Created comprehensive Task 1.15 documentation in `IMPLEMENTATION_PLAN.md` (~330 lines) BEFORE starting implementation.

**Benefits:**
- Clear TypeScript interfaces documented
- Event emission strategy planned
- UI mockups described
- Testing strategy defined
- User found architectural issue (server vs client events) during review

**Lesson:**
Detailed planning documents help identify issues before coding and serve as implementation guide.

## Next Steps

### Immediate (Task 1.16)

**Implement Server-to-Client Event Streaming**

**Option 1: AI SDK Streaming Metadata (Recommended)**
```typescript
// In app/api/chat/route.ts
return streamText({
  // ...
  experimental_telemetry: {
    onStepFinish: async (step) => {
      // Optimization stats available here
      const stats = { ... };

      // Send via streaming metadata
      return {
        metadata: {
          optimizationEvent: stats
        }
      };
    }
  }
});

// In components/ChatArea.tsx (client)
const { messages, metadata } = useChat({
  // ...
  onFinish: (message, { metadata }) => {
    if (metadata?.optimizationEvent) {
      window.dispatchEvent(new CustomEvent('optimizationEvent', {
        detail: metadata.optimizationEvent
      }));
    }
  }
});
```

**Option 2: Global Event Store + Polling**
```typescript
// Create app/api/optimization-events/route.ts
let eventStore: OptimizationEvent[] = [];

export async function GET() {
  const events = eventStore;
  eventStore = []; // Clear after reading
  return Response.json({ events });
}

// In optimization code, push to store
global.optimizationEvents.push(event);

// In client, poll every 2 seconds
setInterval(async () => {
  const res = await fetch('/api/optimization-events');
  const { events } = await res.json();
  events.forEach(e => window.dispatchEvent(...));
}, 2000);
```

### Future Enhancements

1. **Aggregated Stats Panel**
   - Show cumulative token savings over session
   - Display average savings percentage by tool
   - Track total API calls and filtering effectiveness

2. **Export Debug Logs**
   - Download optimization history as JSON
   - Share with team for analysis
   - Debug specific optimization decisions

3. **Threshold Tuning UI**
   - Adjust filter thresholds from UI
   - See impact on savings in real-time
   - Save preferred settings to localStorage

4. **Optimization Recommendations**
   - Suggest threshold adjustments based on usage
   - Identify tools that benefit most from filtering
   - Recommend enabling/disabling specific filters

## Success Metrics

### ✅ Completed

- [x] LeftSidebar adapted for token optimization panel
- [x] RightSidebar adapted for API call history panel
- [x] TypeScript interfaces defined for both event types
- [x] Event listeners implemented and working
- [x] Test buttons emit sample events successfully
- [x] UI displays events with proper styling
- [x] Color-coded badges for event types
- [x] Token savings stats displayed correctly
- [x] Before/after size comparisons shown
- [x] Smooth animations and transitions
- [x] Environment variable toggles working (dev:full, dev:left, dev:right)
- [x] Documentation complete (IMPLEMENTATION_PLAN.md + checkpoint)

### ⏳ Pending

- [ ] Server-to-client event streaming implemented
- [ ] Real optimization events flowing to UI
- [ ] Integration testing with live agent queries
- [ ] Stats verification (UI matches console logs)

---

**Task 1.15 Status: UI Complete ✅ | Server Streaming Pending 🔄**

This implementation provides fully functional debugging sidebars with beautiful UI, comprehensive event handling, and test functionality. The remaining work is implementing the server-to-client streaming mechanism to connect live optimization stats to the UI panels.

**Key Achievement:** Repurposed RAG-focused sidebars into powerful token optimization debugging tools, saving ~4 hours of UI development while maintaining visual consistency.
