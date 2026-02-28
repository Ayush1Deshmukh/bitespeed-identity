import express, { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import bodyParser from 'body-parser';

const app = express();
const prisma = new PrismaClient();
app.use(bodyParser.json());

app.post('/identify', async (req: Request, res: Response) => {
  const { email, phoneNumber } = req.body;
  const phoneStr = phoneNumber ? phoneNumber.toString() : null;

  if (!email && !phoneStr) {
    return res.status(400).json({ error: "Email or phoneNumber required" });
  }

  const existingContacts = await prisma.contact.findMany({
    where: {
      OR: [
        { email: email ?? undefined },
        { phoneNumber: phoneStr ?? undefined }
      ]
    }
  });

  if (existingContacts.length === 0) {
    const newContact = await prisma.contact.create({
      data: {
        email,
        phoneNumber: phoneStr,
        linkPrecedence: 'primary'
      }
    });
    return res.status(200).json(formatOutput(newContact, []));
  }

  let primaryIds = new Set<number>();
  for (const contact of existingContacts) {
    primaryIds.add(contact.linkPrecedence === 'primary' ? contact.id : contact.linkedId!);
  }

  let primaries = await prisma.contact.findMany({
    where: { id: { in: Array.from(primaryIds) } },
    orderBy: { createdAt: 'asc' }
  });

  const mainPrimary = primaries[0]!;

  if (primaries.length > 1) {
    const deprecatedPrimaries = primaries.slice(1);
    for (const p of deprecatedPrimaries) {
      await prisma.contact.update({
        where: { id: p.id },
        data: { linkPrecedence: 'secondary', linkedId: mainPrimary.id }
      });
      await prisma.contact.updateMany({
        where: { linkedId: p.id },
        data: { linkedId: mainPrimary.id }
      });
    }
  }

  const exactMatch = existingContacts.find((c: any) => 
    (email ? c.email === email : true) && 
    (phoneStr ? c.phoneNumber === phoneStr : true)
  );

  if (!exactMatch && email && phoneStr) {
    await prisma.contact.create({
      data: {
        email,
        phoneNumber: phoneStr,
        linkedId: mainPrimary.id,
        linkPrecedence: 'secondary'
      }
    });
  }

  const allRelated = await prisma.contact.findMany({
    where: {
      OR: [
        { id: mainPrimary.id },
        { linkedId: mainPrimary.id }
      ]
    }
  });

  res.status(200).json(formatOutput(mainPrimary, allRelated));
});

function formatOutput(primary: any, all: any[]) {
  const emails = Array.from(new Set([primary.email, ...all.map((c: any) => c.email)].filter(Boolean)));
  const phoneNumbers = Array.from(new Set([primary.phoneNumber, ...all.map((c: any) => c.phoneNumber)].filter(Boolean)));
  const secondaryContactIds = all.filter((c: any) => c.id !== primary.id).map((c: any) => c.id);

  return {
    contact: {
      primaryContatctId: primary.id,
      emails,
      phoneNumbers,
      secondaryContactIds
    }
  };
}

app.listen(3000, () => {
  console.log('Server running on port 3000');
});