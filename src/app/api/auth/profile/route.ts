import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/jwt';
import { dynamo, TABLES } from '@/lib/dynamodb';
import { GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('autorx_token')?.value;
    if (!token) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });

    const payload = await verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Token không hợp lệ' }, { status: 401 });

    const res = await dynamo.send(new GetCommand({ TableName: TABLES.USER, Key: { id: payload.userId } }));
    if (!res.Item) return NextResponse.json({ error: 'Không tìm thấy người dùng' }, { status: 404 });

    const { password: _, ...user } = res.Item as Record<string, unknown> & { password: string };
    return NextResponse.json({ user });
  } catch {
    return NextResponse.json({ error: 'Lỗi máy chủ' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const token = request.cookies.get('autorx_token')?.value;
    if (!token) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });

    const payload = await verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Token không hợp lệ' }, { status: 401 });

    const body = await request.json();
    const { name, phone, address, note } = body;

    if (!name?.trim()) return NextResponse.json({ error: 'Họ tên là bắt buộc' }, { status: 400 });
    if (!phone?.trim()) return NextResponse.json({ error: 'Số điện thoại là bắt buộc' }, { status: 400 });
    if (!address?.trim()) return NextResponse.json({ error: 'Địa chỉ là bắt buộc' }, { status: 400 });

    await dynamo.send(new UpdateCommand({
      TableName: TABLES.USER,
      Key: { id: payload.userId },
      UpdateExpression: 'SET #n = :n, phone = :p, address = :a, note = :note',
      ExpressionAttributeNames: { '#n': 'name' },
      ExpressionAttributeValues: {
        ':n': name.trim(),
        ':p': phone.trim(),
        ':a': address.trim(),
        ':note': note ? note.trim() : null,
      },
    }));

    const res = await dynamo.send(new GetCommand({ TableName: TABLES.USER, Key: { id: payload.userId } }));
    const { password: _, ...user } = res.Item as Record<string, unknown> & { password: string };
    return NextResponse.json({ user, success: true });
  } catch {
    return NextResponse.json({ error: 'Lỗi cập nhật thông tin' }, { status: 500 });
  }
}
