#pragma once
#include <iostream>
#include <memory>
#include <string>
#include <sstream>

// Helper to emit JSON events
void emit_sp_event(const std::string& action, const std::string& payload) {
    std::cout << "{\"type\": \"viz_event\", \"payload\": {\"action\": \"" << action << "\", " << payload << "}}" << std::endl;
}

// Simulated Control Block
struct VizBlock {
    int use_count;
    int weak_count;
    void* ptr;
    void* id; // Self address as ID

    VizBlock(void* p) : use_count(1), weak_count(0), ptr(p), id(this) {
        std::stringstream ss;
        ss << "\"id\": \"" << id << "\", \"ptr\": \"" << ptr << "\", \"use\": " << use_count << ", \"weak\": " << weak_count;
        emit_sp_event("new_block", ss.str());
    }

    ~VizBlock() {
         std::stringstream ss;
         ss << "\"id\": \"" << id << "\"";
         emit_sp_event("delete_block", ss.str());
    }

    void add_ref() {
        use_count++;
        std::stringstream ss;
        ss << "\"id\": \"" << id << "\", \"use\": " << use_count << ", \"weak\": " << weak_count;
        emit_sp_event("update_ref", ss.str());
    }

    void release_ref() {
        use_count--;
        std::stringstream ss;
        ss << "\"id\": \"" << id << "\", \"use\": " << use_count << ", \"weak\": " << weak_count;
        emit_sp_event("update_ref", ss.str());
        
        if (use_count == 0) {
            // Free the managed pointer (Simulated)
            std::stringstream ss_free;
            ss_free << "\"ptr\": \"" << ptr << "\"";
            emit_sp_event("free_data", ss_free.str());
            
            if (weak_count == 0) {
                delete this;
            }
        }
    }
};

template <typename T>
class VizSharedPtr {
private:
    T* ptr;
    VizBlock* block;
    std::string name; // Optional variable name for viz

public:
    // Default Constructor
    VizSharedPtr() : ptr(nullptr), block(nullptr) {
       emit_sp_event("init", "\"type\": \"smart_ptr\"");
    }

    // Constructor with new pointer
    explicit VizSharedPtr(T* p, std::string n = "sp") : ptr(p), name(n) {
        block = new VizBlock(p);
        emit_sp_event("init", "\"type\": \"smart_ptr\"");
        
        std::stringstream ss;
        ss << "\"var\": \"" << name << "\", \"target\": \"" << block->id << "\"";
        emit_sp_event("bind_var", ss.str());
    }

    // Copy Constructor
    VizSharedPtr(const VizSharedPtr& other, std::string n = "sp_copy") : ptr(other.ptr), block(other.block), name(n) {
        if (block) {
            block->add_ref();
            std::stringstream ss;
            ss << "\"var\": \"" << name << "\", \"target\": \"" << block->id << "\"";
            emit_sp_event("bind_var", ss.str());
        }
    }

    // Destructor
    ~VizSharedPtr() {
        if (block) {
            std::stringstream ss;
            ss << "\"var\": \"" << name << "\", \"target\": null"; // Unbind
            emit_sp_event("unbind_var", ss.str());
            block->release_ref();
        }
    }

    // Assignment Operator
    VizSharedPtr& operator=(const VizSharedPtr& other) {
        if (this == &other) return *this;

        // 1. Release current
        if (block) {
            std::stringstream ss;
            ss << "\"var\": \"" << name << "\", \"target\": null";
            emit_sp_event("unbind_var", ss.str());
            block->release_ref();
        }

        // 2. Copy new
        ptr = other.ptr;
        block = other.block;
        
        // 3. Add ref
        if (block) {
            block->add_ref();
            std::stringstream ss;
            ss << "\"var\": \"" << name << "\", \"target\": \"" << block->id << "\"";
            emit_sp_event("bind_var", ss.str());
        }
        
        return *this;
    }

    // Rename helper (allow setting name after construction if needed)
    void set_name(std::string n) {
        name = n;
        if (block) {
             std::stringstream ss;
             ss << "\"var\": \"" << name << "\", \"target\": \"" << block->id << "\"";
             emit_sp_event("bind_var", ss.str());
        }
    }

    T& operator*() const { return *ptr; }
    T* operator->() const { return ptr; }
    
    int use_count() const { return block ? block->use_count : 0; }
};
