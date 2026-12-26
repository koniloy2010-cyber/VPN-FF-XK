package com.sonicsync.pro.imo.data

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import kotlinx.coroutines.flow.Flow

@Dao
interface AudioSourceDao {
    @Query("SELECT * FROM audio_sources ORDER BY sortOrder ASC, id ASC")
    fun observeAll(): Flow<List<AudioSourceEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(source: AudioSourceEntity): Long

    @Update
    suspend fun update(source: AudioSourceEntity)

    @Delete
    suspend fun delete(source: AudioSourceEntity)
}

@Dao
interface StudioProfileDao {
    @Query("SELECT * FROM profiles ORDER BY updatedAtEpochMs DESC")
    fun observeAll(): Flow<List<StudioProfileEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(profile: StudioProfileEntity): Long

    @Delete
    suspend fun delete(profile: StudioProfileEntity)
}

@Dao
interface RoutingLogDao {
    @Query("SELECT * FROM routing_logs ORDER BY timestampMs DESC LIMIT 250")
    fun observeRecent(): Flow<List<RoutingLogEntity>>

    @Insert
    suspend fun insert(entry: RoutingLogEntity)

    @Query("DELETE FROM routing_logs")
    suspend fun clearAll()
}
