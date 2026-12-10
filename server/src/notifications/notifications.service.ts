import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Notification } from './schemas/notification.schema';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectModel(Notification.name)
    private notificationModel: Model<Notification>,
  ) {}

  async createNewShowNotification(data: {
    movieId: string;
    movieTitle: string;
    posterPath?: string;
  }) {
    return this.notificationModel.create({
      title: 'New Show Released!',
      message: `Tickets are now open for ${data.movieTitle}. Book your seats now!`,
      movieId: data.movieId,
      posterPath: data.posterPath || '',
      readBy: [],
    });
  }

  async createBookingNotification(data: {
    userId: string;
    bookingId: string;
    movieId: string;
    posterPath?: string;
    title: string;
    message: string;
    kind?: 'booking' | 'review';
  }) {
    return this.notificationModel.create({
      title: data.title,
      message: data.message,
      movieId: data.movieId,
      posterPath: data.posterPath || '',
      user: data.userId,
      bookingId: data.bookingId,
      kind: data.kind || 'booking',
      readBy: [],
    });
  }

  // Announcements for everyone plus this user's own booking updates
  private visibleTo(userId: string) {
    return { $or: [{ user: null }, { user: userId }] };
  }

  async getUserNotifications(userId: string) {
    const items = await this.notificationModel
      .find(this.visibleTo(userId))
      .sort({ createdAt: -1 })
      .limit(20);

    const notifications = items.map((n) => ({
      _id: n._id,
      title: n.title,
      message: n.message,
      movieId: n.movieId,
      posterPath: n.posterPath,
      kind: n.kind || 'show',
      bookingId: n.bookingId || null,
      createdAt: n.createdAt,
      isRead: (n.readBy || []).includes(userId),
    }));

    const unreadCount = notifications.filter((n) => !n.isRead).length;

    return {
      success: true,
      unreadCount,
      notifications,
    };
  }

  async markAsRead(userId: string, notificationId: string) {
    await this.notificationModel.updateOne(
      { _id: notificationId, ...this.visibleTo(userId) },
      { $addToSet: { readBy: userId } },
    );
    return { success: true };
  }

  async markAllAsRead(userId: string) {
    await this.notificationModel.updateMany(
      this.visibleTo(userId),
      { $addToSet: { readBy: userId } },
    );
    return { success: true };
  }
}
