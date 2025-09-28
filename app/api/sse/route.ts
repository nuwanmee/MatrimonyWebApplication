import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.role) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const headers = {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
  };

  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder();
      const streamId = session.user.role === 'ADMIN' ? 'admin-stream' : `user-stream-${session.user.id}`;
      globalThis.sseClients = globalThis.sseClients || new Map();
      globalThis.sseClients.set(streamId, (event: string, data: any) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      });

      request.signal.onabort = () => {
        globalThis.sseClients.delete(streamId);
      };
    },
  });

  return new NextResponse(stream, { headers });
}

export function broadcastSSE(streamId: string, event: string, data: any) {
  const sendEvent = globalThis.sseClients?.get(streamId);
  if (sendEvent) {
    sendEvent(event, data);
  }
}


// import { NextRequest, NextResponse } from 'next/server';
// import { getServerSession } from 'next-auth/next';
// import { authOptions } from '@/lib/auth';

// export async function GET(request: NextRequest) {
//   const session = await getServerSession(authOptions);
//   if (!session?.user?.id || !session.user.role) {
//     return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
//   }

//   const headers = {
//     'Content-Type': 'text/event-stream',
//     'Cache-Control': 'no-cache',
//     'Connection': 'keep-alive',
//   };

//   const stream = new ReadableStream({
//     start(controller) {
//       const encoder = new TextEncoder();
//       const streamId = session.user.role === 'ADMIN' ? 'admin-stream' : `user-stream-${session.user.id}`;
//       globalThis.sseClients = globalThis.sseClients || new Map();
//       globalThis.sseClients.set(streamId, (event: string, data: any) => {
//         controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
//       });

//       request.signal.onabort = () => {
//         globalThis.sseClients.delete(streamId);
//       };
//     },
//   });

//   return new NextResponse(stream, { headers });
// }

// export function broadcastSSE(streamId: string, event: string, data: any) {
//   const sendEvent = globalThis.sseClients?.get(streamId);
//   if (sendEvent) {
//     sendEvent(event, data);
//   }
// }