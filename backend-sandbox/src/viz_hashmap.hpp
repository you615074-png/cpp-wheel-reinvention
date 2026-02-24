#pragma once
#include <iostream>
#include <vector>
#include <list>
#include <string>
#include <sstream>

// Helper to emit JSON events
void emit_map_event(const std::string& action, const std::string& payload) {
    std::cout << "{\"type\": \"viz_event\", \"payload\": {\"action\": \"" << action << "\", " << payload << "}}" << std::endl;
}

template <typename K, typename V>
class VizHashMap {
private:
    struct Node {
        K key;
        V value;
    };
    
    std::vector<std::list<Node>> buckets;
    size_t bucket_count;
    size_t size_;

public:
    VizHashMap(size_t n_buckets = 5) : bucket_count(n_buckets), size_(0) {
        buckets.resize(bucket_count);
        std::stringstream ss;
        ss << "\"type\": \"hashmap\", \"buckets\": " << bucket_count;
        emit_map_event("init", ss.str());
    }

    // Simple Hash Function (Modulo)
    size_t hash(const K& key) const {
        // For simple int keys
        return (size_t)key % bucket_count;
    }

    void insert(const K& key, const V& value) {
        size_t idx = hash(key);
        
        std::stringstream ss_hash;
        ss_hash << "\"key\": " << key << ", \"bucket\": " << idx;
        emit_map_event("hash_calc", ss_hash.str());

        // Check for existence
        for (auto& node : buckets[idx]) {
            if (node.key == key) {
                node.value = value; // Update
                std::stringstream ss;
                ss << "\"key\": " << key << ", \"val\": " << value << ", \"bucket\": " << idx << ", \"update\": true";
                emit_map_event("put", ss.str());
                return;
            }
        }

        // Insert new
        buckets[idx].push_back({key, value});
        size_++;
        
        std::stringstream ss;
        ss << "\"key\": " << key << ", \"val\": " << value << ", \"bucket\": " << idx << ", \"update\": false";
        emit_map_event("put", ss.str());
    }

    V get(const K& key) {
        size_t idx = hash(key);
        
        std::stringstream ss_hash;
        ss_hash << "\"key\": " << key << ", \"bucket\": " << idx;
        emit_map_event("hash_calc", ss_hash.str());

        for (const auto& node : buckets[idx]) {
            if (node.key == key) {
                std::stringstream ss;
                ss << "\"key\": " << key << ", \"val\": " << node.value << ", \"bucket\": " << idx << ", \"found\": true";
                emit_map_event("get", ss.str());
                return node.value;
            }
        }
        
        std::stringstream ss;
        ss << "\"key\": " << key << ", \"bucket\": " << idx << ", \"found\": false";
        emit_map_event("get", ss.str());
        return V(); // Default
    }

    void remove(const K& key) {
        size_t idx = hash(key);
        
        auto& bucket = buckets[idx];
        for (auto it = bucket.begin(); it != bucket.end(); ++it) {
            if (it->key == key) {
                bucket.erase(it);
                size_--;
                
                std::stringstream ss;
                ss << "\"key\": " << key << ", \"bucket\": " << idx;
                emit_map_event("del", ss.str());
                return;
            }
        }
    }
};
