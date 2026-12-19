// Embind bindings for the web visualizer: records with the real library and replays with Playback.
// JavaScript only draws what Run exposes; no sorting or replay logic lives on the JS side.

#include <sortrace/sortrace.hpp>

#include <emscripten/bind.h>
#include <emscripten/val.h>

#include <cstdint>
#include <span>
#include <string>
#include <vector>

using namespace sortrace;

namespace {

// Per-slot state the page colours by. Keep in sync with STATE in web/views.js.
enum SlotState : std::uint8_t { Idle = 0, Settled = 1, Compare = 2, Write = 3, Mark = 4 };

class Run
{
public:
    /// Records @p algorithm over @p values and loads it. On failure the previous run stays loaded.
    bool load(int algorithm, const emscripten::val& values)
    {
        if (algorithm < 0 || static_cast<std::size_t>(algorithm) >= kAlgorithms.size())
            return false;

        const auto data = emscripten::convertJSArrayToNumberVector<int>(values);
        if (data.empty())
            return false;

        try
        {
            Playback<int> next;
            if (!next.load(recordShared<int>(kAlgorithms[static_cast<std::size_t>(algorithm)].type, data)))
                return false;

            // Counters at every position, so scrubbing backwards needs no recount.
            const auto ops = next.getOperations();
            std::vector<std::uint32_t> comparisons(ops.size() + 1, 0);
            std::vector<std::uint32_t> moves(ops.size() + 1, 0);
            for (std::size_t i = 0; i < ops.size(); ++i)
            {
                const auto type = ops[i].type;
                comparisons[i + 1] = comparisons[i] + (type == OperationType::Compare ? 1u : 0u);
                moves[i + 1] = moves[i] + (type == OperationType::Swap || type == OperationType::Overwrite ? 1u : 0u);
            }

            m_Playback = std::move(next);
            m_Comparisons = std::move(comparisons);
            m_Moves = std::move(moves);
            m_States.assign(data.size(), Idle);
            return true;
        }
        catch (...) // A throwing algorithm must not take the page down.
        {
            return false;
        }
    }

    std::size_t forward(std::size_t count)
    {
        while (count-- > 0 && m_Playback.stepForward()) {}
        return position();
    }

    std::size_t backward(std::size_t count)
    {
        while (count-- > 0 && m_Playback.stepBackward()) {}
        return position();
    }

    /// Moves to @p index, clamped to [0, total()].
    std::size_t seek(double index)
    {
        // !(index > 0) also catches NaN, whose conversion to an integer is undefined.
        const double clamped = !(index > 0) ? 0 : (index > static_cast<double>(total()) ? static_cast<double>(total()) : index);
        const auto target = static_cast<std::size_t>(clamped);
        return target >= position() ? forward(target - position()) : backward(position() - target);
    }

    std::size_t position() const { return m_Playback.getCurrentOperationIndex(); }
    std::size_t total() const { return m_Playback.getTotalOperations(); }
    std::size_t size() const { return m_Playback.getData().size(); }
    bool finished() const { return m_Playback.isLoaded() && position() == total(); }

    std::uint32_t comparisons() const { return m_Comparisons.empty() ? 0 : m_Comparisons[position()]; }
    std::uint32_t moves() const { return m_Moves.empty() ? 0 : m_Moves[position()]; }

    // Views into wasm memory: they go stale when memory grows, so JS takes fresh ones every frame.
    emscripten::val data() const
    {
        const auto values = m_Playback.getData();
        return emscripten::val(emscripten::typed_memory_view(values.size(), values.data()));
    }

    emscripten::val states()
    {
        for (std::size_t i = 0; i < m_States.size(); ++i)
            m_States[i] = m_Playback.isSettled(i) ? Settled : Idle;

        if (const auto* op = m_Playback.getCurrentOperation())
        {
            const bool compare = op->type == OperationType::Compare;
            if (compare || op->type == OperationType::Swap || op->type == OperationType::Overwrite)
                for (const int index : { op->indexA, op->indexB })
                    if (index >= 0)
                        m_States[static_cast<std::size_t>(index)] = compare ? Compare : Write;
        }

        for (const auto& [id, index] : m_Playback.getMarks())
            if (index >= 0 && static_cast<std::size_t>(index) < m_States.size())
                m_States[static_cast<std::size_t>(index)] = Mark;

        return emscripten::val(emscripten::typed_memory_view(m_States.size(), m_States.data()));
    }

private:
    Playback<int>              m_Playback;
    std::vector<std::uint32_t> m_Comparisons;
    std::vector<std::uint32_t> m_Moves;
    std::vector<std::uint8_t>  m_States;
};

emscripten::val listAlgorithms()
{
    auto list = emscripten::val::array();
    for (const auto& info : algorithms())
    {
        auto entry = emscripten::val::object();
        entry.set("name", std::string(info.meta.name));
        entry.set("complexity", std::string(info.meta.complexity));
        entry.set("description", std::string(info.meta.description));
        list.call<void>("push", entry);
    }
    return list;
}

} // namespace

EMSCRIPTEN_BINDINGS(sortrace)
{
    emscripten::function("algorithms", &listAlgorithms);
    emscripten::class_<Run>("Run")
        .constructor<>()
        .function("load", &Run::load)
        .function("forward", &Run::forward)
        .function("backward", &Run::backward)
        .function("seek", &Run::seek)
        .function("position", &Run::position)
        .function("total", &Run::total)
        .function("size", &Run::size)
        .function("finished", &Run::finished)
        .function("comparisons", &Run::comparisons)
        .function("moves", &Run::moves)
        .function("data", &Run::data)
        .function("states", &Run::states);
}
