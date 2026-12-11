import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Session from '@/models/Session';
import mongoose from 'mongoose';
import { getRegistrationStatus } from '@/lib/registration';
import { SEASON_START } from '@/lib/season';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ program: string }> | { program: string } }
) {
  try {
    await connectDB();
    
    // Handle Next.js 16 async params
    const resolvedParams = await Promise.resolve(params);
    const programId = resolvedParams.program;
    
    // Check if the program parameter is a valid MongoDB ObjectId
    const isObjectId = mongoose.Types.ObjectId.isValid(programId);
    
    if (!isObjectId) {
      console.error(`Invalid ObjectId format: ${programId}`);
      return NextResponse.json(
        { message: 'Invalid program ID format' },
        { status: 400 }
      );
    }

    // Find the session by _id to get the program name
    const referenceSession = await Session.findById(programId).lean();
    
    if (!referenceSession) {
      return NextResponse.json(
        { message: 'Program not found' },
        { status: 404 }
      );
    }

    const programName = referenceSession.programName;

    // Fetch all sessions for the same program (case-insensitive)
    // Escape regex metacharacters: program names like "Co-op Tech & Judith S. Kaye"
    // contain "." and could contain "(" or "+".
    const escapedName = programName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const sessions = await Session.find({
      programName: { $regex: new RegExp(`^${escapedName}$`, 'i') },
      sessionDate: { $gte: SEASON_START },
    })
      .sort({ sessionDate: 1, sessionTime: 1 })
      .lean();

    // Meeting links stay out of the response until registration opens.
    const { open } = await getRegistrationStatus();

    // Public endpoint: return only what the program page shows. The presenter's
    // name and email stay out of the response.
    const sessionsWithStringIds = sessions.map(session => ({
      _id: session._id.toString(),
      programName: session.programName,
      sessionDate: session.sessionDate,
      sessionTime: session.sessionTime,
      sessionType: session.sessionType,
      meetingType: session.meetingType,
      meetingLink: open ? session.meetingLink : undefined,
      teamsLink: open ? session.teamsLink : undefined,
    }));

    console.log(`Found ${sessions.length} sessions for program: ${programName}`);
    return NextResponse.json({ programName, sessions: sessionsWithStringIds });
  } catch (error) {
    console.error('Error fetching sessions:', error);
    return NextResponse.json(
      { message: 'Failed to fetch sessions' },
      { status: 500 }
    );
  }
} 